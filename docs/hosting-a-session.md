---
title: Hosting a session
---

# Hosting a Session

> **Last verified:** 2026-12-03 against commit `9ed4d5f`.

From an empty browser to a running estimation session, as the host experiences it.

## Creating the room

The landing screen numbers its two steps — **1. Your Profile** and **2. Create or Join a
Room** — and asks for:

1. **Your profile** — display name, avatar and player colour. Every swatch is named in the
   active language instead of exposing its hex value, and the browser remembers the choice
   (`localStorage`: `planit_name`, `planit_avatar`, `planit_color`), so your next room starts
   already filled in. A returning visitor sees that identity as a one-row summary with
   **Edit profile** instead of both pickers; **Done** closes them again and returns focus to
   **Edit profile**, while Edit moves focus to the name field. A first visit starts with the
   pickers open.
2. **The room** — an optional title (up to 120 characters) and the estimation deck. The
   picker previews a preset deck as a row of cards, so Fibonacci, T-shirt and the other
   presets can be compared before the room exists; a custom deck shows its translated label
   instead of the typed cards:

| Deck                | Cards                                         |
| ------------------- | --------------------------------------------- |
| Fibonacci (default) | 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, ?, ☕      |
| Modified Fibonacci  | 0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100, ?, ☕ |
| Powers of 2         | 1, 2, 4, 8, 16, 32, 64, ?, ☕                 |
| T-Shirt Sizes       | XS, S, M, L, XL, XXL, ?, ☕                   |
| Custom              | 2–30 unique non-empty cards you define        |

Clicking while the socket is still connecting is safe: the request is queued and runs exactly once when the socket opens — a second click while it is queued is ignored.

On a wide screen the copy, a six-card showcase and the three-step flow — create and share,
vote hidden, accept and continue — take the left column while the form takes the right; below
the `lg` breakpoint those panels disappear and the form follows the copy in one column. Below
`sm` the title, card padding and gaps shrink as well, so on a 375×667 phone the primary action
sits inside the first screen once the profile is compact.

When the browser remembers a room, the lobby says it is checking that session before enabling
either action; the note clears as soon as the check settles.

The room is created and you enter as **host and spectator** — you have every moderation
power and no vote until you flip your own voter/spectator switch. Voting starts when the
team does, not when the room is minted.

## The setup screen

A brand-new room has no stories, so it opens on the guided setup instead of a voting table.
The room title and the deck are configured from the gear in the header — the settings modal
is their only home — so the setup screen itself only prepares the backlog.

Stories are added one at a time by default: type a title, optionally a description, and press
**Add Story**. **Add Several** opens a dialog where each line is a story; a `;` or `|`
separates the title from the description — commas stay inside the title, blank or title-less
lines are skipped, and a large paste is sent in frame-sized batches up to the 200-story
quota.

Staged stories are listed with a remove button until you press **Start Estimating**; only
then do they reach the room. The **first story in the backlog starts estimating
immediately**; the rest wait as `pending`. Delete the last story and the room returns to the
setup screen. Participants who join before you stage anything see a waiting card instead of
an empty deck.

## Getting people in

The address bar mirrors the room: entering one rewrites the URL to `https://your-host/#CODE`,
and leaving removes the code again, so copying the address is always the same as copying the
invite. Clicking the room code in the top bar copies that same link.
The code is 8 characters, case-insensitive, with `0`/`O` and `1`/`I` excluded so it can be
read aloud without ambiguity.

Two gates you control:

- **Lock the room** — blocks new joins. Reconnects of existing participants still work.
- **End the session** — closes the room for good: no new joins, no votes, and everyone gets
  the summary (see [Session Summary and Export](./session-summary-and-export.md)).

## Running the session

Everything the host and co-hosts can do — reveal, reset, accept, timer, kick, promote,
transfer — is in [Roles and Permissions](./roles-and-permissions.md); the round mechanics and statistics are in
[Voting and Results](./voting-and-results.md). Two host-specific habits worth adopting:

- **Appoint a co-host early.** If your connection drops, even for a moment, the host role
  moves to the next online admin — or, failing that, to any online participant — and does not come back on reconnect.
- **Use the timer** for timeboxing: presets of 30/60/120/300 seconds, or a custom duration;
  everyone sees the countdown, only admins control it.
