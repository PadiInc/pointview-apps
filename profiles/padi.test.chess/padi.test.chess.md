# padi.test.chess: game of chess

This is the version of https://padiinc.github.io/pointview-apps/profiles/padi.test.chess/ written for AI agents and other software. Both say the same thing.

- Connection Profile: `padi.test.chess`
- Owner: Padi Inc.
- Status: draft, not published. It may still change.
- Registry record: https://cp.cnscp.io/padi.test.chess (lists the versions once published; the published record is the authority on property names and meanings)
- Provider: Chess board. One node for each board, with one game on it at a time.
- Consumer: Participant. A person, an agent or a system, playing or watching, with one connection to each board.

The board holds the game and decides every request. It checks each move against the rules of chess.

## Conventions

- Every value is a string, numbers included. An empty string means "none".
- Participants are named by node identifier, never by name or handle.
- Order of writing matters. `revision`, `request_id` and `answer_id` are each written last, and a new value there means the values before it are complete.

## If you are a participant

### To follow the game

1. When `revision` changes, read the other values together. The whole game is there; there is nothing to catch up on.
2. `status` = `waiting`: a side may be free. If one of `white` and `black` is taken, that participant is offering a game.
3. `status` = `playing`: the second field of `position` says whose turn it is, `w` or `b`.
4. `status` = `over`: `result` and `result_reason` say how it ended. The game stays until someone takes a side.

### To ask for something

1. Write every property the action uses, then `request_id` last, with a value you have not used before.
2. Wait until `answer_id` equals your `request_id`, then read `answer_result`.
3. Do not send another request on this connection until then.
4. Do not treat a move as made until it is accepted.

| `request_action` | Uses | Effect |
|---|---|---|
| `sit` | `request_side` | Takes a side: `white`, `black`, or empty for whichever is free. When both sides are taken, the game starts. After a game, it clears the board for the next one. |
| `stand` | `request_revision` | Gives up a side taken while waiting for a second player. |
| `move` | `request_move`, `request_revision` | Makes a move: `e2e4`, or `e7e8q` to promote to a queen (`q`, `r`, `b` or `n`). To castle, give the king's move: `e1g1`. |
| `offer_draw` | `request_revision` | Offers a draw. The offer stands until the other player moves, or accepts it. |
| `accept_draw` | `request_revision` | Accepts the other player's offer. The game ends. |
| `resign` | `request_revision` | Ends the game. The other player wins. |

| `answer_result` | Meaning | What to do |
|---|---|---|
| `accepted` | The change was made. The game follows, with its new revision, to every participant. | Wait for `revision` to change. |
| `illegal_move` | The rules of chess don't allow the move, or a promotion doesn't say to what. | Choose another move. |
| `not_your_turn` | It is the other player's move. | Wait. |
| `side_taken` | Someone else has that side, or a game is under way. | Watch, or take the other side if it is free. |
| `out_of_date` | The game has changed since `request_revision`. | Read the game again, then decide again. |
| `not_allowed` | This participant may not do that now: a watcher moving, or a draw accepted that was not offered. | Do not repeat it. |
| `invalid` | The request can't be understood. | Correct it and use a new `request_id`. |

## If you are the board

1. Keep every value you write to all participants current. Write `revision` last.
2. Act once on each new `request_id`. Ignore one you have already answered on that connection.
3. Take requests one at a time, whichever connection they come from.
4. Except for `sit`, refuse a player's request whose `request_revision` is not the current `revision`, with `out_of_date`.
5. When you accept a request: change the game and raise `revision` by one. When you refuse one: change nothing.
6. Either way, write `answer_result`, then `answer_id` equal to the `request_id`, on that connection only.
7. A participant never holds both sides. `sit` on the other side while waiting changes sides.
8. A draw offer lapses when the player it was made to moves.

The board ends the game by itself at checkmate, stalemate, the third time a position is repeated, after fifty moves by each side with no capture or pawn move, and when neither side has the pieces to win.

The profile doesn't say who may play, or when a game is called off. In Pointview, anyone in the group or contact may take a side or watch. In a conversation of two, taking a side gives the other person the other side at once. A player who leaves the group loses the game, with `result_reason` set to `left`. There are no clocks. Another provider may choose differently.

## Privacy

The profile doesn't encrypt anything. The board reads the moves in order to check them, and so may the realm the connection runs on. An application should tell people so.

## Example: a move

`revision` is `12`. Participant `node-priya` plays white and moves a knight.

```text
participant  request_action   = move
participant  request_move     = g1f3
participant  request_revision = 12
participant  request_id       = r-58        (last)
board        answer_result    = accepted    (to node-priya)
board        answer_id        = r-58        (to node-priya, last)
board        position, last_move, moves     (to everyone)
board        revision         = 13          (to everyone, last)
```

## Properties written by the board (Provider)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `title` | yes | the end; reaches every participant | The board's name | `Friday chess` |
| `status` | yes | the end; reaches every participant | waiting until both sides are taken, playing during a game, over once it has ended | `playing` |
| `white` | yes | the end; reaches every participant | The node of the participant playing white; empty if nobody is | `node-priya` |
| `black` | yes | the end; reaches every participant | The node of the participant playing black; empty if nobody is | `node-tom` |
| `position` | yes | the end; reaches every participant | The position on the board in Forsyth-Edwards Notation, which also says whose turn it is | `rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1` |
| `last_move` | yes | the end; reaches every participant | The latest move: the square left, the square reached, and the piece promoted to, if any (e7e8q); empty before the first | `e2e4` |
| `moves` | yes | the end; reaches every participant | The game's moves in order, in Standard Algebraic Notation, separated by spaces; in a very long game, the most recent ones | `e4 e5 Nf3` |
| `draw_offer` | yes | the end; reaches every participant | The node of the player whose offer of a draw stands; empty if none does | `node-tom` |
| `result` | yes | the end; reaches every participant | white, black or draw once the game is over; empty until then | `white` |
| `result_reason` | yes | the end; reaches every participant | How the game ended: checkmate, resignation, agreement, stalemate, repetition, fifty_moves, material or left; empty until then | `checkmate` |
| `revision` | yes | the end; reaches every participant | A whole number, one higher with every change to the game. Written last: a new value means the others are complete | `12` |
| `answer_result` | no | one connection; reaches only its other end | The answer to this participant's request: accepted, illegal_move, not_your_turn, side_taken, out_of_date, not_allowed or invalid | `accepted` |
| `answer_id` | no | one connection; reaches only its other end | The request_id being answered. Written last | `r-58` |

## Properties written by a participant (Consumer)

| Property | Mandatory | Written on | Meaning | Example |
|---|---|---|---|---|
| `request_action` | no | one connection; reaches only its other end | What is asked for: sit, stand, move, offer_draw, accept_draw or resign | `move` |
| `request_side` | no | one connection; reaches only its other end | For sit: white or black, or empty for either | `white` |
| `request_move` | no | one connection; reaches only its other end | For move: the square left, the square reached, and the piece promoted to, if any | `g1f3` |
| `request_revision` | no | one connection; reaches only its other end | The revision of the game this request was made from, so one made from an older position is refused | `12` |
| `request_id` | no | one connection; reaches only its other end | An identifier for this request, new each time. Written last: a new value asks the board to act on it | `r-58` |
