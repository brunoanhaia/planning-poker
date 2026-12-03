---
title: Joining a session
---

# Joining a Session

> **Last verified:** 2026-12-03 against commit `9ed4d5f`.

## Getting in

- **The easy way** is the invite link — `https://the-host/#CODE` opens the landing screen
  with the join tab pre-filled and the code already typed in.
- **The address bar is the link.** Entering a room rewrites the URL to the same
  `https://the-host/#CODE` form, so anyone inside can copy the address to invite the next
  person. Leaving the room removes the code again.
- **The manual way** is the code itself: 8 characters, uppercase-enforced as you type,
  case-insensitive on the wire. The field's example has the same eight characters, so it
  cannot suggest a shorter code. `0`/`O` and `1`/`I` never appear in a code, so a code read
  aloud cannot be misheard into another character.

Your display name, avatar and player colour are remembered from the last time, and a new
joiner enters as a **voter**. A returning visitor sees the remembered identity as a one-row
summary and can join without reopening the picker; **Edit profile** is there if the name or
avatar needs to change.

## What the room does with you

- The server issues a **session token** bound to your participant, stored per tab and per
  room. Reopening the same room in the same browser rebinds the same participant — you keep
  your seat, your role and your revealed history instead of appearing twice in the roster.
- **A remembered room is checked first.** Before offering to return to a room from a previous visit, the client asks the server whether it still exists — a check that seats nobody and changes nothing. The lobby names the check while it runs and clears the note once the answer arrives. A room the server has forgotten is dropped with its tokens, silently: no switch dialog for a session that is gone. If the check times out, the client keeps the session and falls back to the join path, which clears a room that disappeared meanwhile; a mistyped code for a different room never clears the stored session.
- **One browser holds one room session.** Creating or joining a different room while one is
  active opens a confirmation: go back to the existing room, or end it and continue with the
  new one.
- **One tab owns your seat.** Opening the room in a second tab of the same browser transfers
  the participant there; the older tab receives a notice and stops updating instead of
  fighting for the connection.
- Join before the host staged the first story? You see a waiting card — the deck appears
  when the session starts.

## When the join is refused

| The app says                      | Why                                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Room not found                    | The code is mistyped, or the room was reclaimed after 24 hours idle with everyone disconnected, or the session ended. |
| Room is locked                    | The host locked the room. Ask them to unlock.                                                                         |
| Room is full                      | The room holds its cap of 100 participants.                                                                           |
| This session has ended            | The host ended the session — ask for a new room.                                                                      |
| You are barred (removed recently) | A kick bars this browser for a short window (`requirements.md`, FR 19); wait and re-enter.                            |

A mistyped code in the lobby never drops the token of the room you already have — the two
are deliberately separate.

## If the connection drops

Nothing to do: the banner names the state (reconnecting, offline, or waking a sleeping server — with a retry once it answers), the browser retries every 2 seconds and re-presents the session token, which
rebinds your existing participant with the same seat and role. If you were the host, note
that the host role moves on disconnect — see [Roles and Permissions](./roles-and-permissions.md). Everything else that
can go wrong, including the two deliberate close codes, is in [Troubleshooting](./troubleshooting.md).
