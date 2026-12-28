# padi.test.todo: shared to-do list

This is the version of https://padiinc.github.io/pointview-apps/profiles/padi.test.todo/ written for AI agents and other software. Both say the same thing.

- Connection Profile: `padi.test.todo`
- Owner: Padi Inc.
- Status: draft, not published. It may still change.
- Registry record: https://cp.cnscp.io/padi.test.todo (lists the versions once published; the published record is the authority on property names and meanings)
- Provider: To-do list. One node for each list. The node's identifier is the list's identifier.
- Consumer: Participant. A person, an agent or a system, with one connection to each list.

The list holds the items and decides every change. A participant reads items and asks for changes.

## Conventions

- Every value is a string, numbers included. An empty string means "none".
- Participants are named by node identifier, never by name or handle.
- Dates are ISO 8601 (`2027-01-09`). Times are ISO 8601 in UTC (`2026-12-24T21:10:00.000Z`).
- A connection holds only the latest value of each property. It carries one item, one request and one answer at a time.
- Order of writing matters. `item_revision`, `request_id` and `answer_id` are each written last, and a new value there means the values before it are complete. Never act on the others until it changes.

## If you are a participant

### To read the list

1. For a summary only, read `title`, `open_count` and `total_count`. Ask for nothing.
2. To get the items, write `seen_revision` = `0`, or the highest revision you already hold.
3. When `item_revision` changes, read all the `item_*` properties. Store the item under `item_id`, replacing any older copy. If `item_state` is `removed`, delete your copy.
4. Write `seen_revision` = that `item_revision`. This also asks for the next item.
5. Repeat until `seen_revision` equals `latest_revision`. Keep listening: later changes arrive the same way.
6. Show items in the order of `item_added_at`, not the order they arrived.

If you share the connection with another device of the same participant, items may come again. Ignore any whose `item_revision` you already hold.

### To change the list

1. Write every property the action uses (table below), including empty ones, so that no value is left over from an earlier request.
2. Write `request_id` last, with a value you have not used before.
3. Wait until `answer_id` equals your `request_id`, then read `answer_result`.
4. Do not send another request on this connection until then.
5. Do not change your own copy as if the request had succeeded. The changed item arrives as in "To read the list".

| `request_action` | `request_item` | `request_text` | `request_assignee` | `request_due` | Effect |
|---|---|---|---|---|---|
| `add` | empty | required | node or empty | date or empty | Adds an open item. The list gives it an `item_id`. |
| `edit` | required | required | node or empty | date or empty | Replaces all three values. Empty clears the assignee or the date, so send unchanged values too. |
| `done` | required | not used | not used | not used | Marks the item done. |
| `reopen` | required | not used | not used | not used | Marks a done item open. |
| `remove` | required | not used | not used | not used | Removes the item for good. |

| `answer_result` | Meaning | What to do |
|---|---|---|
| `accepted` | The change was made. | Wait for the item. |
| `not_found` | No such item, or it was removed. | Catch up, then decide again. |
| `not_allowed` | You may not make this change. | Do not repeat it. |
| `invalid` | Unknown action, empty or overlong text, or a bad date. | Correct it and use a new `request_id`. |
| `full` | The list holds as many items as it can. | Do not repeat it until an item is removed. |

## If you are the list

1. Keep `title`, `open_count`, `total_count` and `latest_revision` current at all times. Removed items are not counted.
2. When a connection's `seen_revision` is below `latest_revision`, write to that connection the item with the lowest revision above `seen_revision`, with `item_revision` last. Send nothing more there until `seen_revision` changes.
3. Send removed items too, with `item_state` = `removed` and an empty `item_text`.
4. Act once on each new `request_id`. Ignore one you have already answered on that connection.
5. Take requests one at a time, whichever connection they come from.
6. When you accept a request: change the item, raise `latest_revision` by one, and give that number to the item.
7. When you refuse one: change nothing, and do not raise the revision.
8. Either way, write `answer_result`, then `answer_id` equal to the `request_id`, on that connection only.
9. Never reuse an `item_id`.

Who may do what, and how many items a list may hold, are for each list to decide. In Pointview, any member may add, edit, tick and reopen. Only an admin, or the participant in `item_added_by`, may remove. A list there holds up to 200 items.

## Privacy

The profile encrypts nothing. The list's node can read every item, and so may the realm the connection runs on. Tell people so, and do not put secrets in a list.

## Example: ticking an item

`latest_revision` is `11`. Participant `node-anto` marks item `k3f9` done.

```text
participant  request_action  = done
participant  request_item    = k3f9
participant  request_id      = r-58        (last)
list         answer_result   = accepted    (to node-anto)
list         answer_id       = r-58        (to node-anto, last)
list         open_count      = 2           (to everyone)
list         latest_revision = 12          (to everyone)
list         item_id         = k3f9        (to each connection whose seen_revision is 11)
list         item_state      = done        (with the item's other properties)
list         item_revision   = 12          (last)
participant  seen_revision   = 12          (each of them)
```

## Properties written by the list (Provider)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `title` | yes | the end; reaches every participant | The list's name | `Fit-out jobs` |
| `open_count` | yes | the end; reaches every participant | How many items are still to do | `3` |
| `total_count` | yes | the end; reaches every participant | How many items the list has, done or not, leaving out removed ones | `4` |
| `latest_revision` | yes | the end; reaches every participant | The list's newest revision: a whole number, one higher with every change to any item. A participant whose seen_revision equals it has everything | `12` |
| `item_id` | no | one connection; reaches only its other end | The identifier of the item being reported, given by the list and never reused | `k3f9` |
| `item_text` | no | one connection; reaches only its other end | What there is to do, up to 500 characters | `Choose floor tile` |
| `item_state` | no | one connection; reaches only its other end | The item's state: open, done or removed | `open` |
| `item_assignee` | no | one connection; reaches only its other end | The node of the participant the item is for; empty when it is for anyone | `node-priya` |
| `item_due` | no | one connection; reaches only its other end | The day the item is due, an ISO 8601 date; empty when it has none | `2027-01-09` |
| `item_added_by` | no | one connection; reaches only its other end | The node of the participant who added the item | `node-anto` |
| `item_added_at` | no | one connection; reaches only its other end | The time the item was added, ISO 8601. Items are shown in this order | `2026-12-24T20:55:00.000Z` |
| `item_changed_by` | no | one connection; reaches only its other end | The node of the participant who last changed the item | `node-anto` |
| `item_changed_at` | no | one connection; reaches only its other end | The time of the item's last change, ISO 8601 | `2026-12-24T21:10:00.000Z` |
| `item_revision` | no | one connection; reaches only its other end | The revision at which this item last changed. Written last: a new value marks the item as complete | `12` |
| `answer_result` | no | one connection; reaches only its other end | What became of the request named in answer_id: accepted, not_found, not_allowed, invalid or full | `accepted` |
| `answer_id` | no | one connection; reaches only its other end | The request_id of the request being answered. Written after answer_result | `r-58` |

## Properties written by a participant (Consumer)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `seen_revision` | yes | one connection; reaches only its other end | The highest item_revision this participant has received in full; 0 to be sent the list from the start | `11` |
| `request_action` | no | one connection; reaches only its other end | The change asked for: add, edit, done, reopen or remove | `done` |
| `request_item` | no | one connection; reaches only its other end | The item_id of the item to change; empty for add | `k3f9` |
| `request_text` | no | one connection; reaches only its other end | The item's text, for add and edit | `Choose floor tile` |
| `request_assignee` | no | one connection; reaches only its other end | The node of the participant the item is for, for add and edit; empty for anyone | `node-priya` |
| `request_due` | no | one connection; reaches only its other end | The day the item is due, for add and edit, an ISO 8601 date; empty for none | `2027-01-09` |
| `request_id` | no | one connection; reaches only its other end | An identifier for this request, new each time. Written last: a new value asks the list to act on it | `r-58` |
