# padi.test.meeting: specification

This is the specification of the Connection Profile `padi.test.meeting`, in the version written for AI agents and other software. https://padiinc.github.io/pointview-apps/profiles/padi.test.meeting/ says the same thing for people.

- Connection Profile: `padi.test.meeting`
- Owner: Padi Inc.
- Registry record: https://cp.cnscp.io/padi.test.meeting (lists the published versions; the published record is the authority on property names and meanings, and this specification on how they are used)
- Provider: Meeting. One node for each meeting, each series and each occurrence. The node's identifier is the meeting's identifier.
- Consumer: Participant. A person, an agent or a system, with one connection to each meeting it answers.

The meeting says what it is, when it is and who is coming. A participant says whether it will be there. The meeting decides whether to accept that.

## Conventions

- Every value is a string, numbers included. An empty string, or a value never written, means "none".
- Participants and meetings are named by node identifier, never by name or handle.
- Times are ISO 8601 in UTC (`2027-01-13T15:00:00.000Z`).
- A connection holds only the latest value of each property. It carries one response and one answer at a time.
- `response_id` and `answer_id` are each written last. A new value there means the values before it are complete. Do not act on the others until it changes.

## Three kinds of meeting

| `kind` | What it is | Properties only it uses |
|---|---|---|
| `single` | A one-off meeting. | none |
| `series` | A recurring meeting. It holds the rule. | `time_zone`, `recurrence`, `next_occurrence` |
| `occurrence` | One date of a series, with its own time, state and answers. | `series`, `original_start` |

A series has no node for most of its dates. A date gets one when it is the next date, or once someone has opened, answered or changed it.

To work out the dates of a series:

1. Take `starts_at` as the first date and apply `recurrence` in `time_zone`. The local clock time stays the same when the clocks change, so the UTC time may not.
2. For each occurrence of the series, replace the date equal to its `original_start` with that occurrence as it now is: its own `starts_at`, `minutes` and `state`.
3. Every other date has the series' own values.

`original_start` never changes, so it identifies a date even after the occurrence is moved.

## If you are a participant

### To follow a meeting

1. Read `title`, `kind`, `state`, `starts_at`, `minutes`, `opens_before` and `video`. They are always there.
2. Read `coming`, `not_coming` and `no_answer` for who said what. Each is a list of node identifiers separated by single spaces.
3. The meeting opens for joining `opens_before` minutes before `starts_at`. How to join its call is not part of this profile.

### To answer

1. Write `response`: `yes`, `no`, or empty to take your answer back.
2. Write `response_for`. On a series, the `original_start` of the one date you mean, or empty for every date. On the other kinds, always empty.
3. Write `response_id` last, with a value you have not used before.
4. Wait until `answer_id` equals your `response_id`, then read `answer_result`. Do not send another response on this connection until then.

| `answer_result` | Meaning | What to do |
|---|---|---|
| `accepted` | Your answer counts. The lists show it. | Nothing. |
| `not_allowed` | You may not take part in this meeting. | Do not repeat it. |
| `invalid` | An unknown `response`, or a `response_for` that is not a date of this series. | Correct it and use a new `response_id`. |
| `over` | The meeting, or that date, is over or cancelled. | Do not repeat it. |

## If you are the meeting

1. Keep the properties every participant sees current at all times.
2. Act once on each new `response_id`. Ignore one you have already answered on that connection.
3. When you accept a response, update the three lists first. Then write `answer_result`, then `answer_id` equal to the `response_id`, on that connection only.
4. When you refuse one, change nothing but `answer_result` and `answer_id`.
5. Put every participant in exactly one of the three lists.
6. A response to one date of a series, by `response_for`, belongs to that date's occurrence. If it has no node yet, give it one.

## How answers combine

- An answer to one date stands over an answer to the whole series, whichever came first.
- An answer to the series covers every date without an answer of its own, those still to come included.
- When a meeting or an occurrence moves to another start, the answers given for the old start no longer count, and everyone is asked again. An answer to the series does not cover a date that has been moved.
- An answer may reach the meeting another way, for example from a participant's calendar or from an application's own page. The latest one stands. Read the lists, not your own last response, for how things are.

An application may offer more than this. In Pointview, answering for all dates in the app first clears what that participant had said to single dates.

## What each meeting decides for itself

Who may take part is up to the provider. In Pointview it is the members of the meeting's group, or both people of a contact. Whoever planned the meeting counts as coming until they say otherwise, and an AI member is not counted and gets `not_allowed`.

## What this profile leaves out

- Planning, changing and cancelling a meeting. There is no way to ask for these here.
- How to get into the call. `video` says only that there is one.
- Who joined. A provider that keeps that does so elsewhere.

## Privacy

The profile encrypts nothing. The meeting's node can read every value, and so may the realm the connection runs on. Tell people so.

## Example: no to one date

Participant `node-anto` cannot make 20 January, a date of the series `node-weekly` that has no node yet.

```text
participant  response        = no                          (to node-weekly)
participant  response_for    = 2027-01-20T15:00:00.000Z
participant  response_id     = r-58                        (last)
occurrence   kind            = occurrence                  (a new node, to everyone)
occurrence   series          = node-weekly
occurrence   original_start  = 2027-01-20T15:00:00.000Z
occurrence   not_coming      = node-anto
series       answer_result   = accepted                    (to node-anto)
series       answer_id       = r-58                        (to node-anto, last)
```

## Properties written by the meeting (Provider)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `title` | yes | the end; reaches every participant | The meeting's name | `Weekly review` |
| `kind` | yes | the end; reaches every participant | What this meeting is: single, series or occurrence | `occurrence` |
| `state` | yes | the end; reaches every participant | Where it stands: planned, cancelled or over | `planned` |
| `starts_at` | yes | the end; reaches every participant | When it starts, ISO 8601 in UTC. For a series, the start of its first date | `2027-01-13T15:00:00.000Z` |
| `minutes` | yes | the end; reaches every participant | How long it lasts, in minutes | `60` |
| `opens_before` | yes | the end; reaches every participant | How many minutes before its start the meeting opens for joining; 0 when it opens at its start | `10` |
| `video` | yes | the end; reaches every participant | Whether it has a video call: yes or no | `yes` |
| `about` | no | the end; reaches every participant | What it is about, up to 500 characters | `To-do app and chess` |
| `time_zone` | no | the end; reaches every participant | For a series: the time zone its rule is kept in, an IANA name | `America/New_York` |
| `recurrence` | no | the end; reaches every participant | For a series: the rule it repeats by, an iCalendar RRULE value | `FREQ=WEEKLY;BYDAY=WE` |
| `next_occurrence` | no | the end; reaches every participant | For a series: the node of its next date | `node-13jan` |
| `series` | no | the end; reaches every participant | For an occurrence: the node of its series | `node-weekly` |
| `original_start` | no | the end; reaches every participant | For an occurrence: the start the rule gives it, ISO 8601 in UTC. It stays the same if the occurrence is moved | `2027-01-13T15:00:00.000Z` |
| `coming` | no | the end; reaches every participant | The nodes of the participants who said yes, separated by spaces | `node-anto node-maria` |
| `not_coming` | no | the end; reaches every participant | The nodes of the participants who said no, separated by spaces | `node-toby` |
| `no_answer` | no | the end; reaches every participant | The nodes of the participants who have not answered, separated by spaces | `node-chen node-sam` |
| `answer_result` | no | one connection; reaches only its other end | What became of the response named in answer_id: accepted, not_allowed, invalid or over | `accepted` |
| `answer_id` | no | one connection; reaches only its other end | The response_id of the response being answered. Written after answer_result | `r-58` |

## Properties written by a participant (Consumer)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `response` | no | one connection; reaches only its other end | The participant's answer: yes or no; empty to take an answer back | `no` |
| `response_for` | no | one connection; reaches only its other end | On a series, the original_start of the one date meant; empty means every date. Always empty on the other kinds | `2027-01-20T15:00:00.000Z` |
| `response_id` | no | one connection; reaches only its other end | An identifier for this response, new each time. Written last: a new value asks the meeting to act on it | `r-58` |
