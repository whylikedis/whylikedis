# The link map

How the pages of the site link to each other, and which addresses open which view. Read from the
built site (`apps/site/.next/server/app`) on 2026-11-29. `node apps/site/check.mjs`, run by every
`npm run build`, fails when this stops being true: a link to no page, an `#anchor` that is no id,
a page nothing links to, a section heading without an id, or an answer fact without its address.

## Every page links to

The top bar and the footer are on every page: `/`, `/facts/`, `/daily/`, `/how-we-check/`,
`/sessions/`, `/questions/`, `/open/`, `/updates/` and `/#where-we-stand`. So no page is a dead
end, and every page in that list is linked from every page. The rest:

| Page                     | Also links to                                                | Linked from                                |
| ------------------------ | ------------------------------------------------------------ | ------------------------------------------ |
| `/`                      | three answers, `/facts/#ch<n>` for each topic                | every page                                 |
| `/facts/`                | `/facts/#ch<n>`, every verified answer                       | every page                                 |
| `/answers/<id>/`         | the other answers ("They might ask next")                    | `/facts/`, `/`, `/updates/`, other answers |
| `/how-we-check/`         | `/method/`                                                   | every page                                 |
| `/method/`               | nothing more                                                 | `/how-we-check/`                           |
| `/daily/`                | an answer; `/daily/practice/` and `/sessions/` once answered | every page                                 |
| `/daily/practice/`       | nothing more                                                 | `/daily/`, drawn in the browser            |
| `/daily/s/<result>/`     | nothing more                                                 | nothing: it is where a shared result lands |
| `/updates/`              | the answers each update names                                | every page                                 |
| `/sign-in/`, `/account/` | each other                                                   | the account button, drawn in the browser   |
| `/play/`                 | `/play/host/`                                                | nothing: not in the navigation yet (#64)   |
| `/play/host/`            | `/play/`                                                     | `/play/`                                   |
| `/play/join/`            | itself, with `?code=`                                        | the join code and QR on the host screen    |

Held docs (`HELD_DOCS`) have no page, and nothing links to them.

## Addresses that open a view

| View                     | Address                                                                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| An answer                | `/answers/<id>/`                                                                                            |
| A card on the facts page | `/facts/#<id>`; a topic: `/facts/#ch<n>`                                                                    |
| A section of an answer   | `#say-it-straight`, `#in-their-own-words`, `#not-saying`, `#record`, `#facts`, `#more-on-this`, `#ask-next` |
| One fact of an answer    | `/answers/<id>/#fact-<n>`: opens that fact, also after a refresh                                            |
| A home page section      | `/#practice-the-talk`, `#heard-it`, `#topics`, `#how-it-works`, `#where-we-stand`, `#sessions`              |
| A step of the method     | `/how-we-check/#step-<n>`, `#labels`, `#every-detail`                                                       |
| A shared daily result    | `/daily/s/<result>/`                                                                                        |
| A live room, as a player | `/play/join/?code=<code>`                                                                                   |

No page keeps a tab or filter in the browser only: the search on `/facts/` goes to the answer's
own address, and the updates feed marks what is new from the reader's last visit, not from the
address.

## Not addressable, on purpose

- **One day's daily question.** `/daily/` always deals today's question. An address for a past day
  would let a reader answer it and fill a gap in a streak, so it needs an owner's decision first.
- **A step of the booking form or the practice talk.** They hold what the reader typed or chose;
  a refresh starts them over.
