# Properties of `select_tracked_pids`

`select_tracked_pids(rows, roots)`, in `tracked_pids.rs`, picks the processes the resource monitor
tracks from one process table snapshot. The tracked set decides whose command lines and memory the
helper reads and reports, so it is a privacy boundary. These are the properties its Aristotle runs
check. They are written by hand from the ticket, without a spec run.

## Terms

- A **row** `(pid, ppid, start)` is one process: its pid, its parent's pid and its start time in ms.
- A pid is **present** when some row has it as its `pid`. Its **start time** is that row's `start`.
- A row **extends** a set of pids when its `ppid` is in the set, and its `start` is not earlier than
  the start time of its parent pid.
- **Unique rows**: no pid is the `pid` of two rows. One snapshot can't hold a pid twice: rows come
  from sysinfo's process map, keyed by pid, or from one Toolhelp snapshot.

The properties are about the result when the function returns. Termination is not claimed: the set
of visited `(pid, start)` pairs, each from a row, is what bounds the loop.

## Properties

For any `rows` and `roots`, with `tracked = select_tracked_pids(rows, roots)`:

1. **Only the tree** (unique rows). Every tracked pid is reached from a present root by a finite
   chain `r = p0, p1, …, pk`, where each `p(i+1)` is the pid of a row that extends `{p(i)}`. So a
   process that started before its parent pid's process, the parent pid having been reused, is
   never tracked through that parent, and a parent cycle with no present root tracks nothing.
2. **The whole tree** (unique rows). Every present root is tracked, and the pid of every row that
   extends `tracked` is tracked.
3. **Nothing else** (any rows). Every tracked pid is present, so roots missing from the rows are
   ignored. With no present root, `tracked` is empty.
4. **No panic** (any rows and roots), including duplicated pids, cyclic parent links (a process
   its own parent, or longer cycles), pid `0`, equal start times and the extreme values of `u32`
   and `u64`.

Properties 1 and 2 together say `tracked` is exactly the smallest set holding the present roots
and closed under rows that extend it.

## Decisions

From the ticket: properties 1 to 4, that a child starting at the same ms as its parent belongs to
the tree, and that properties are about the result when the function returns.

Ours:

- **Duplicated pids.** Properties 1 and 2 assume unique rows, since no snapshot the monitor reads
  holds a pid twice. With duplicates, which start time counts for a parent is not specified: the
  code compares a child against the start time of the row the walk reached its parent through, and
  a root against its last row's, but that is an accident of the implementation, not a decision.
  Properties 3 and 4 hold for any rows, and so does the start-time-free part of 1: every tracked
  pid that is not a present root is the pid of a row whose parent is tracked.
- **Allocation failure** is out of scope for property 4: it aborts rather than panics, and the
  queue only gets roots, and rows pushed once per visited `(pid, start)` pair, so its size is
  bounded by the input.
- **Property 1 as a chain** rather than as "the pid of a row whose parent is tracked": the local
  form also holds for a cycle of rows with no root, so on its own it wouldn't rule out a set that
  supports itself.
