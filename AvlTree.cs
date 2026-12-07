namespace HurghadaDelivery;

/// <summary>
/// Customers ordered by name in an AVL tree (a BST that rebalances itself).
/// Search takes about log2(n) steps, and an in-order walk gives the names A to Z.
/// Lectures 1 (BST) and 2 (AVL).
/// </summary>
public class AvlTree
{
    private class Node
    {
        public Customer Value;
        public Node? Left, Right;
        public int Height = 1;
        public Node(Customer value) => Value = value;
    }

    private Node? root;

    public int Count { get; private set; }
    public int Height => HeightOf(root);

    /// <summary>Returns false when a customer with this name is already in the tree.</summary>
    public bool Insert(Customer customer)
    {
        int before = Count;
        root = Insert(root, customer);
        return Count > before;
    }

    public Customer? Search(string name)
    {
        Node? node = root;
        while (node != null)
        {
            int cmp = Compare(name, node.Value.Name);
            if (cmp == 0) return node.Value;
            node = cmp < 0 ? node.Left : node.Right;
        }
        return null;
    }

    /// <summary>The leftmost node: the first name alphabetically.</summary>
    public Customer? Min()
    {
        Node? node = root;
        while (node?.Left != null) node = node.Left;
        return node?.Value;
    }

    /// <summary>Left, node, right: visits the customers in alphabetical order.</summary>
    public IEnumerable<Customer> InOrder() => InOrder(root);

    /// <summary>True when every node has a balance factor of -1, 0 or 1.</summary>
    public bool IsBalanced() => IsBalanced(root);

    private static int Compare(string a, string b) =>
        string.Compare(a, b, StringComparison.OrdinalIgnoreCase);

    private Node Insert(Node? node, Customer customer)
    {
        if (node == null)
        {
            Count++;
            return new Node(customer);
        }

        int cmp = Compare(customer.Name, node.Value.Name);
        if (cmp < 0) node.Left = Insert(node.Left, customer);
        else if (cmp > 0) node.Right = Insert(node.Right, customer);
        else return node; // same name, nothing to insert

        return Rebalance(node);
    }

    private static int HeightOf(Node? node) => node?.Height ?? 0;

    /// <summary>Balance factor = height(left sub-tree) - height(right sub-tree).</summary>
    private static int BalanceFactor(Node node) => HeightOf(node.Left) - HeightOf(node.Right);

    private static void UpdateHeight(Node node) =>
        node.Height = 1 + Math.Max(HeightOf(node.Left), HeightOf(node.Right));

    /// <summary>Fixes the critical node with one of the four rotations: LL, LR, RR, RL.</summary>
    private static Node Rebalance(Node node)
    {
        UpdateHeight(node);
        int balance = BalanceFactor(node);

        if (balance > 1) // left side is too tall
        {
            if (BalanceFactor(node.Left!) < 0)
                node.Left = RotateLeft(node.Left!); // LR case: first turn it into LL
            return RotateRight(node);               // LL case
        }
        if (balance < -1) // right side is too tall
        {
            if (BalanceFactor(node.Right!) > 0)
                node.Right = RotateRight(node.Right!); // RL case: first turn it into RR
            return RotateLeft(node);                    // RR case
        }
        return node;
    }

    // The left child comes up and the node goes down to its right.
    private static Node RotateRight(Node node)
    {
        Node up = node.Left!;
        node.Left = up.Right;
        up.Right = node;
        UpdateHeight(node);
        UpdateHeight(up);
        return up;
    }

    // The right child comes up and the node goes down to its left.
    private static Node RotateLeft(Node node)
    {
        Node up = node.Right!;
        node.Right = up.Left;
        up.Left = node;
        UpdateHeight(node);
        UpdateHeight(up);
        return up;
    }

    private static IEnumerable<Customer> InOrder(Node? node)
    {
        if (node == null) yield break;
        foreach (Customer c in InOrder(node.Left)) yield return c;
        yield return node.Value;
        foreach (Customer c in InOrder(node.Right)) yield return c;
    }

    private static bool IsBalanced(Node? node) =>
        node == null ||
        (Math.Abs(BalanceFactor(node)) <= 1 && IsBalanced(node.Left) && IsBalanced(node.Right));
}
