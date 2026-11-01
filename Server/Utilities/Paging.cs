namespace Tower.Server.Utilities;

public static class Paging
{
    /// <summary>How many results come before a page. Page counts from 1. Capped, as a huge page would overflow an int.</summary>
    public static int Offset(int page, int pageSize)
    {
        return (int)Math.Min((long)(page - 1) * pageSize, int.MaxValue);
    }
}
