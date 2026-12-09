# End-to-end check of the Wassal API against a running server (dotnet run --project backend).
# Covers the money and security paths. Each run adds two riders, a customer and three orders,
# so run it on the local database only. The team's user secrets may point at the live database:
# start the server with $env:ConnectionStrings__DefaultConnection set to a local database first.
# Usage: powershell -ExecutionPolicy Bypass -File backend/Tests/api-check.ps1 -LeaderEmail leader@wassal.test -LeaderPassword <password>
param(
    [Parameter(Mandatory = $true)] [string] $LeaderEmail,
    [Parameter(Mandatory = $true)] [string] $LeaderPassword,
    [string] $Base = 'http://localhost:5250'
)
$ErrorActionPreference = 'Stop'
if (([uri] $Base).Host -notin 'localhost', '127.0.0.1', '[::1]') {
    Write-Host "Refusing to run against $Base : this script creates accounts and orders, so it only runs on localhost."
    exit 1
}
$api = "$Base/api/v1"

function Call([string] $Method, [string] $Path, [string] $Token, $Body) {
    $headers = @{}
    if ($Token) { $headers['Authorization'] = "Bearer $Token" }
    $json = $null
    if ($null -ne $Body) { $json = ConvertTo-Json $Body -Depth 6 -Compress }
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Method $Method -Uri "$api$Path" -Headers $headers -ContentType 'application/json' -Body $json
        $status = [int] $response.StatusCode
        $content = $response.Content
    } catch [System.Net.WebException] {
        if (-not $_.Exception.Response) { throw }
        $status = [int] $_.Exception.Response.StatusCode
        $content = (New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd()
    }
    $parsed = $null
    if ($content) { $parsed = ConvertFrom-Json $content }
    return [pscustomobject] @{ Status = $status; Body = $parsed }
}

function Expect([bool] $Ok, [string] $What) {
    if (-not $Ok) { throw "FAILED: $What" }
    Write-Host "ok  $What"
}

function Login([string] $Email, [string] $Password) {
    $r = Call POST '/auth/login' $null @{ email = $Email; password = $Password }
    Expect ($r.Status -eq 200) "login $Email"
    return $r.Body.accessToken
}

$run = Get-Random -Minimum 1000000 -Maximum 9999999

# 1. The leader
$leader = Login $LeaderEmail $LeaderPassword
$me = (Call GET '/auth/me' $leader).Body
Expect ($me.role -eq 'Leader' -and -not $me.mustChangePassword) 'the leader is logged in and has changed his first password'

# 2. Two new riders: until they change the first password, everything else is refused
$riders = @()
foreach ($n in 1, 2) {
    $email = "check$run-$n@wassal.test"
    $r = Call POST '/users' $leader @{ name = "Check Rider $n"; email = $email; role = 'Rider'; password = 'Start1234' }
    Expect ($r.Status -eq 201) "the leader creates rider $n"
    $first = Login $email 'Start1234'
    Expect ((Call GET '/my/trip' $first).Status -eq 403) "rider $n is refused everything until he changes his password"
    $r = Call POST '/auth/change-password' $first @{ currentPassword = 'Start1234'; newPassword = 'Rider1234' }
    Expect ($r.Status -eq 200 -and -not $r.Body.user.mustChangePassword) "rider $n changes his password"
    $riders += [pscustomobject] @{ Id = $r.Body.user.id; Email = $email; Token = $r.Body.accessToken }
}
$r1 = $riders[0]
$r2 = $riders[1]
Expect ((Call GET '/orders/open' $r1.Token).Status -eq 403) 'a rider cannot open the leader''s orders'

# 3. Orders
$quote = (Call GET '/orders/quote?placeId=13' $leader).Body
Expect ($quote.distanceKm -eq 55 -and $quote.deliveryFee -eq 125) 'Makadi: 55 km from the shop, fee 15 + 2 x 55 = 125'

$phone = "0109$run"
$r = Call POST '/orders' $leader @{ newCustomer = @{ name = "Check Customer $run"; phone = $phone; placeId = 13; address = 'Street 1, Building 2' }; description = 'Check order'; price = 100; prepaid = $false }
Expect ($r.Status -eq 201 -and $r.Body.total -eq 225 -and $r.Body.status -eq 'New') 'a new customer and his order are saved together, total 225'
$cash = $r.Body
$customerId = $cash.customer.id
$r = Call POST '/orders' $leader @{ newCustomer = @{ name = 'Someone Else'; phone = $phone; placeId = 2; address = 'Street 9' }; description = 'Copy'; price = 10; prepaid = $false }
Expect ($r.Status -eq 409) 'a second customer with the same mobile number is refused'
$prepaid = (Call POST '/orders' $leader @{ customerId = $customerId; placeId = 2; description = 'Paid by InstaPay'; price = 50; prepaid = $true }).Body
$atShop = (Call POST '/orders' $leader @{ customerId = $customerId; placeId = 0; description = 'Next door'; price = 10; deliveryFee = 0; prepaid = $false }).Body
Expect ($atShop.deliveryFee -eq 0) 'the leader can set the fee, here 0 for free delivery'

# 4. Assigning, and the trip
$ids = @($cash.id, $prepaid.id, $atShop.id)
Expect ((Call POST '/orders/assign' $leader @{ orderIds = $ids; riderId = $r1.Id }).Status -eq 204) 'three orders assigned to rider 1'
Expect ((Call POST '/orders/assign' $leader @{ orderIds = @($cash.id); riderId = $r2.Id }).Status -eq 409) 'an order already with rider 1 cannot be assigned to rider 2'
Expect ((Call POST "/my/orders/$($cash.id)/deliver" $r2.Token @{ collectedAmount = 225 }).Status -eq 404) 'rider 2 gets 404 on rider 1''s order'
$trip = (Call GET '/my/trip' $r1.Token).Body
Expect ($null -eq $trip.trip -and $trip.waiting.Count -eq 3) 'before starting: no trip, three waiting orders'
$trip = (Call POST '/my/trip' $r1.Token).Body
Expect ($trip.trip.stops.Count -eq 3 -and $trip.trip.stops[0].number -eq 0 -and $trip.trip.legs.Count -eq 3 -and $trip.waiting.Count -eq 0) 'trip started: stop 0 in the shop''s area, then two areas, three legs'

# 5. Delivering
$r = Call POST "/my/orders/$($cash.id)/deliver" $r1.Token @{ collectedAmount = 225 }
Expect ($r.Status -eq 200 -and $r.Body.status -eq 'Delivered' -and $r.Body.collectedAmount -eq 225) 'cash order delivered, 225 collected'
$r = Call POST "/my/orders/$($prepaid.id)/deliver" $r1.Token @{ collectedAmount = 50 }
Expect ($r.Body.collectedAmount -eq 0) 'a prepaid order stores 0 collected, whatever the rider typed'
Expect ((Call POST "/my/orders/$($atShop.id)/not-delivered" $r1.Token @{ reason = 'x' }).Status -eq 400) 'a one-letter reason is refused'
Expect ((Call POST "/my/orders/$($atShop.id)/not-delivered" $r1.Token @{ reason = 'Customer not home' }).Status -eq 204) 'the rider sends one order back with a reason'
$back = (Call GET '/orders/open' $leader).Body | Where-Object { $_.id -eq $atShop.id }
Expect ($back.status -eq 'New' -and $back.notDeliveredReason -eq 'Customer not home' -and $null -eq $back.rider -and $back.sentBackBy.id -eq $r1.Id) 'the leader sees it waiting again, with the reason and who sent it back'
Expect ($null -eq (Call GET '/my/trip' $r1.Token).Body.trip) 'with nothing left to deliver, the trip is over'

# 6. Money
$row = (Call GET '/reports/today' $leader).Body.riders | Where-Object { $_.id -eq $r1.Id }
Expect ($row.delivered -eq 2 -and $row.fees -eq ($cash.deliveryFee + $prepaid.deliveryFee) -and $row.inHand -eq 0) 'today: rider 1 delivered 2 and earned their two delivery fees, prepaid one included'
$day = (Call GET '/reports/riders' $leader).Body | Where-Object { $_.id -eq $r1.Id }
Expect ($day.delivered -eq 2 -and $day.fees -eq $row.fees) 'rider money for today matches: the same delivery fees'
$sales = (Call GET '/reports/daily-sales' $leader).Body
Expect ($sales.Count -eq 30 -and $sales[-1].orders -ge 2) 'daily sales: 30 days, today has the deliveries'
$today = $sales[-1].date
$week = [DateTime]::ParseExact($today, 'yyyy-MM-dd', $null).AddDays(-6).ToString('yyyy-MM-dd')
$span = (Call GET "/reports/riders?from=$week&to=$today" $leader).Body | Where-Object { $_.id -eq $r1.Id }
Expect ($span.delivered -eq 2 -and $span.fees -eq $row.fees) 'rider money over the last week counts the same two deliveries'
Expect ((Call GET "/reports/riders?from=$today&to=$week" $leader).Status -eq 400) 'a range that runs backwards is refused'
$area = (Call GET '/reports/riders?placeId=2' $leader).Body | Where-Object { $_.id -eq $r1.Id }
Expect ($area.delivered -eq 1 -and $area.fees -eq $prepaid.deliveryFee) 'rider money for one area counts only the delivery there'
$mine = (Call GET "/reports/daily-sales?riderId=$($r1.Id)&placeId=13" $leader).Body
Expect ($mine.Count -eq 30 -and $mine[-1].orders -eq 1 -and $mine[-1].sales -eq ($cash.price + $cash.deliveryFee)) 'daily sales for one rider and one area: just the cash order'

# 7. The leader's fixes
Expect ((Call PUT "/orders/$($cash.id)/amount" $leader @{ collectedAmount = 190 }).Body.collectedAmount -eq 190) 'the leader fixes a wrong amount'
$r = Call POST "/orders/$($cash.id)/undeliver" $leader
Expect ($r.Body.status -eq 'WithRider' -and $null -eq $r.Body.collectedAmount) 'the leader undoes a wrong "delivered"'
Expect ((Call POST "/my/orders/$($cash.id)/deliver" $r1.Token @{ collectedAmount = 225 }).Body.status -eq 'Delivered') 'the rider delivers it again'
Expect ((Call DELETE "/orders/$($cash.id)" $leader).Status -eq 409) 'a delivered order cannot be deleted'
Expect ((Call POST "/orders/$($atShop.id)/cancel" $leader).Body.status -eq 'Cancelled') 'the leader cancels the sent-back order'
$gone = (Call POST '/orders' $leader @{ customerId = $customerId; placeId = 2; description = 'Changed my mind'; price = 20; prepaid = $false }).Body
Expect ((Call POST '/orders/assign' $leader @{ orderIds = @($gone.id); riderId = $r1.Id }).Status -eq 204) 'one more order for rider 1'
Expect ((Call POST "/orders/$($gone.id)/cancel" $leader).Body.status -eq 'Cancelled') 'the leader cancels it while rider 1 has it'
$latest = @((Call GET '/my/history' $r1.Token).Body)[0]
Expect ((@($latest.orders) | Where-Object { $_.id -eq $gone.id }).status -eq 'Cancelled' -and $latest.collected -eq 225) 'rider 1''s history shows it cancelled, and his money is unchanged'
Expect ((Call DELETE "/customers/$customerId" $leader).Status -eq 409) 'a customer with orders cannot be deleted'

# 8. Accounts
Expect ((Call POST "/users/$($me.id)/disable" $leader).Status -eq 409) 'the leader cannot disable himself'
Expect ((Call POST "/users/$($r2.Id)/disable" $leader).Status -eq 204) 'the leader disables rider 2'
Expect ((Call POST '/auth/login' $null @{ email = $r2.Email; password = 'Rider1234' }).Status -eq 401) 'a disabled rider cannot log in'

# 9. Refresh tokens (curl.exe keeps the HttpOnly cookie in a file)
$jar = [IO.Path]::GetTempFileName()
$old = [IO.Path]::GetTempFileName()
$body = [IO.Path]::GetTempFileName()
Set-Content -Path $body -Value (ConvertTo-Json @{ email = $r1.Email; password = 'Rider1234' } -Compress) -Encoding ASCII
$code = & curl.exe -s -o NUL -w '%{http_code}' -c $jar -H 'Content-Type: application/json' --data-binary "@$body" "$api/auth/login"
Expect ($code -eq '200') 'login sets the refresh cookie'
Copy-Item $jar $old -Force
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $jar -c $jar -X POST "$api/auth/refresh"
Expect ($code -eq '200') 'refresh gives a new access token and a new cookie'
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $old -X POST "$api/auth/refresh"
Expect ($code -eq '401') 'a refresh token works only once'
Copy-Item $jar $old -Force
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $jar -c $jar -X POST "$api/auth/logout"
Expect ($code -eq '204') 'logout'
$code = & curl.exe -s -o NUL -w '%{http_code}' -b $old -X POST "$api/auth/refresh"
Expect ($code -eq '401') 'after logout the refresh token is gone from the database'
Remove-Item $jar, $old, $body

Write-Host 'API check passed.'
