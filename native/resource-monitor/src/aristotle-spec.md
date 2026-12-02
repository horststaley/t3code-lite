# Properties of `select_tracked_pids`

`select_tracked_pids(rows, roots)`, in `tracked_pids.rs`, picks the processes the resource monitor
tracks from one process table snapshot. The tracked set decides whose command lines and memory the
helper reads and reports, so it is a privacy boundary. These are the properties its Aristotle runs
check. They are written by hand from the ticket, without a spec run.

## Terms

- A **row** `(pid, ppid, start)` is one process: its pid, its parent's pid and its start time in ms.
- A pid is **present** when some row has it as its `pid`.
- A root's **row** is the last row in `rows` with that root as its `pid`.
- A row `C` **extends** a row `P` when `C.ppid = P.pid` and `C.start >= P.start`.
- The **reached rows** are the smallest set of rows that holds the row of every present root and
  every row that extends a reached row.

The properties are about the result when the function returns. Termination is not claimed: the set
of visited `(pid, start)` pairs, each from a row, is what bounds the loop.

## Properties

For any `rows` and `roots`, duplicated pids included, with
`tracked = select_tracked_pids(rows, roots)`:

1. **Only the tree.** Every tracked pid is the `pid` of a reached row: the last row of a chain
   `R0, R1, …, Rk` where `R0` is a present root's row and each `R(i+1)` extends `Ri`. So a
   process that started before its parent pid's process, the parent pid having been reused, is
   never tracked through that parent, and the rows of a parent cycle that no chain from a present
   root's row reaches pull nothing in.
2. **The whole tree.** The `pid` of every reached row is tracked: every present root, and every
   process whose row extends a reached row.
3. **Nothing else.** Every tracked pid is present, so roots missing from the rows are ignored.
   With no present root, `tracked` is empty.
4. **No panic**, including duplicated pids, cyclic parent links (a process its own parent, or
   longer cycles), pid `0`, equal start times and the extreme values of `u32` and `u64`.

Together, 1 and 2 say `tracked` is exactly the set of pids of the reached rows. When no pid is in
two rows, the only row a row can extend is its parent pid's row, and the ticket's wording follows:
a tracked pid is a present root or the pid of a row whose parent is tracked and that started no
earlier than it, and every such row is tracked. Property 1 asks more than that wording, as below.

## Decisions

From the ticket: properties 1 to 4, that a child starting at the same ms as its parent belongs to
the tree, and that properties are about the result when the function returns.

Ours:

- **Duplicated pids.** One snapshot shouldn't hold a pid twice: rows come from sysinfo's process
  map, keyed by pid, or from one Toolhelp snapshot. The properties still hold for any rows, so a
  reused pid can't pull in an unrelated process even then. For a parent pid with several rows, the
  start time that counts is that of each of its reached rows. A root's own row, where its chain
  starts, is its last row, which `discover` also uses for an external process's identity.
- **Property 1 as a chain** rather than as "the pid of a row whose parent is tracked": the local
  form also holds for a cycle of rows with no root, so on its own it wouldn't rule out a set that
  supports itself.
- **Running out of resources** is out of scope for property 4: allocation failure, capacity
  overflow, and failing to seed the random keys of `HashMap` and `HashSet`. They depend on the
  machine and the input's size, not its values. The queue only gets roots, and rows pushed at most
  once per visited `(pid, start)` pair of their parent pid, so its size is finite. With one row per
  pid it grows with the input, but with duplicated pids it can grow with its square, so a few MB of
  such rows can need more memory than the machine has.
