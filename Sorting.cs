namespace HurghadaDelivery;

/// <summary>
/// The comparison sorts from lecture 3. Each one counts its comparisons so the
/// reports can show how much work it did.
/// </summary>
public static class Sorting
{
    public const int Selection = 1, Bubble = 2, Insertion = 3, Merge = 4, Quick = 5;

    public static readonly string[] Names = { "", "Selection", "Bubble", "Insertion", "Merge", "Quick" };

    /// <summary>Comparisons made by the last call to Sort.</summary>
    public static long Comparisons { get; private set; }

    public static void Sort<T>(int algorithm, T[] items, Comparison<T> compare)
    {
        Comparisons = 0;
        Comparison<T> counted = (a, b) => { Comparisons++; return compare(a, b); };

        switch (algorithm)
        {
            case Selection: SelectionSort(items, counted); break;
            case Bubble: BubbleSort(items, counted); break;
            case Insertion: InsertionSort(items, counted); break;
            case Merge: MergeSort(items, new T[items.Length], 0, items.Length - 1, counted); break;
            case Quick: QuickSort(items, 0, items.Length - 1, counted); break;
            default: throw new ArgumentException("Unknown sorting algorithm: " + algorithm);
        }
    }

    // Find the smallest item in the unsorted part and swap it to the front.
    private static void SelectionSort<T>(T[] a, Comparison<T> compare)
    {
        for (int i = 0; i < a.Length - 1; i++)
        {
            int min = i;
            for (int j = i + 1; j < a.Length; j++)
                if (compare(a[j], a[min]) < 0) min = j;
            (a[i], a[min]) = (a[min], a[i]);
        }
    }

    // Swap neighbours that are out of order; the largest item bubbles to the end each pass.
    private static void BubbleSort<T>(T[] a, Comparison<T> compare)
    {
        for (int pass = 0; pass < a.Length - 1; pass++)
        {
            bool swapped = false;
            for (int j = 0; j < a.Length - 1 - pass; j++)
            {
                if (compare(a[j], a[j + 1]) > 0)
                {
                    (a[j], a[j + 1]) = (a[j + 1], a[j]);
                    swapped = true;
                }
            }
            if (!swapped) break; // already sorted
        }
    }

    // Take the next item and slide it left into its place among the sorted ones.
    private static void InsertionSort<T>(T[] a, Comparison<T> compare)
    {
        for (int i = 1; i < a.Length; i++)
        {
            T item = a[i];
            int j = i - 1;
            while (j >= 0 && compare(a[j], item) > 0)
            {
                a[j + 1] = a[j];
                j--;
            }
            a[j + 1] = item;
        }
    }

    // Split in half, sort each half, then merge the two sorted halves.
    private static void MergeSort<T>(T[] a, T[] temp, int left, int right, Comparison<T> compare)
    {
        if (left >= right) return;
        int middle = (left + right) / 2;
        MergeSort(a, temp, left, middle, compare);
        MergeSort(a, temp, middle + 1, right, compare);

        int i = left, j = middle + 1, k = left;
        while (i <= middle && j <= right)
            temp[k++] = compare(a[i], a[j]) <= 0 ? a[i++] : a[j++];
        while (i <= middle) temp[k++] = a[i++];
        while (j <= right) temp[k++] = a[j++];
        for (k = left; k <= right; k++) a[k] = temp[k];
    }

    // Pick the last item as the pivot, put smaller items before it, then sort both sides.
    private static void QuickSort<T>(T[] a, int low, int high, Comparison<T> compare)
    {
        if (low >= high) return;
        T pivot = a[high];
        int boundary = low;
        for (int j = low; j < high; j++)
        {
            if (compare(a[j], pivot) < 0)
            {
                (a[boundary], a[j]) = (a[j], a[boundary]);
                boundary++;
            }
        }
        (a[boundary], a[high]) = (a[high], a[boundary]);
        QuickSort(a, low, boundary - 1, compare);
        QuickSort(a, boundary + 1, high, compare);
    }
}
