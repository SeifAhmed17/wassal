namespace HurghadaDelivery;

/// <summary>
/// Hash table with separate chaining: every slot holds a linked list, and keys that
/// hash to the same slot (a collision) are chained in that list.
/// Lecture 5.
/// </summary>
public class HashTable<TKey, TValue> where TKey : notnull
{
    private class Entry
    {
        public TKey Key;
        public TValue Value;
        public Entry? Next;
        public Entry(TKey key, TValue value, Entry? next) { Key = key; Value = value; Next = next; }
    }

    // ponytail: the table never grows, so chains get longer as items are added.
    // Rehash into a bigger table when Count / TableSize gets large.
    private readonly Entry?[] slots;

    public HashTable(int tableSize) => slots = new Entry?[tableSize];

    public int Count { get; private set; }
    public int TableSize => slots.Length;

    /// <summary>h(x) = hash(x) % TableSize, as in the lecture.</summary>
    public int SlotOf(TKey key)
    {
        int code = key switch
        {
            int number => number,
            string text => HashText(text),
            _ => key.GetHashCode(),
        };
        return (code & int.MaxValue) % slots.Length; // "& int.MaxValue" drops the minus sign
    }

    /// <summary>Adds the key, or replaces its value if the key is already there.</summary>
    public void Put(TKey key, TValue value)
    {
        int slot = SlotOf(key);
        for (Entry? e = slots[slot]; e != null; e = e.Next)
        {
            if (e.Key.Equals(key))
            {
                e.Value = value;
                return;
            }
        }
        slots[slot] = new Entry(key, value, slots[slot]);
        Count++;
    }

    public bool TryGet(TKey key, out TValue value)
    {
        for (Entry? e = slots[SlotOf(key)]; e != null; e = e.Next)
        {
            if (e.Key.Equals(key))
            {
                value = e.Value;
                return true;
            }
        }
        value = default!;
        return false;
    }

    public List<TValue> Values()
    {
        var values = new List<TValue>();
        foreach (Entry? head in slots)
            for (Entry? e = head; e != null; e = e.Next) values.Add(e.Value);
        return values;
    }

    /// <summary>The keys chained in one slot, to display the table.</summary>
    public List<TKey> KeysInSlot(int slot)
    {
        var keys = new List<TKey>();
        for (Entry? e = slots[slot]; e != null; e = e.Next) keys.Add(e.Key);
        return keys;
    }

    // Turns text into a number: every character shifts the total and adds its own code.
    private static int HashText(string text)
    {
        int code = 0;
        foreach (char c in text) code = unchecked(code * 31 + c);
        return code;
    }
}
