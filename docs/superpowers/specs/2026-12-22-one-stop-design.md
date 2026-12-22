# One-stop MAYA: from idea to a running app

**Why:** any business or person should go from a spoken idea to an app they can share, run and trust, without leaving MAYA. Everything must run on free tiers.

## Approaches
1. MAYA hosts everything: simplest, but people are tied to MAYA.
2. Deploy to each person's own Vercel and GitHub: cheap for us, but most people have no such account.
3. **Chosen:** MAYA hosts, and the code can be downloaded.

## Order, each checked on the live system before the next
1. **Launch:** link previews (title, summary, picture) and a link name the owner chooses. Old links keep working.
2. **Run:** one page per app with its address, visitors, take offline, and earlier versions that can go live again.
3. **Stay healthy:** a live app reports its own crashes; the owner is alerted and fixes it with one tap.
4. **Members:** sign-in inside apps, so each person sees their own data.
5. **Get paid:** payment confirmed on the order with the owner's own Razorpay keys.
6. **Own it:** download the code; own domain later (needs a paid domain).

## Rules
- Private apps never get a preview picture, summary or search listing.
- Visitor counts store a number per day and nothing about the visitor. Bots and the owner's private link are not counted.
- Crash reports come from the public, so their text is never trusted: only known JavaScript error shapes are kept, anything else becomes a fixed sentence. Otherwise a stranger could write instructions into the fix request.
- A link name is 3 to 40 lowercase letters, digits and single hyphens.

## Not now
Teams, analytics by page or place, automatic fixing without the owner's tap.

## Members (step 4)
- Apps never collect passwords. "Sign in" opens MAYA's `/join/<name>` page, which uses MAYA's own sign-in, asks once before sharing the person's name and email with that app's owner, and returns them with a token for that app only.
- Published pages cannot store anything, so the token stays in the address, like the private link. It lasts 90 days and signing in again is one tap.
- A list has one of three member modes. `own`: each person sees and changes only their entries. `read`: members read what the owner posts. `shared`: members see everyone's entries and change their own. No mode means today's public or private rules.
- Lists that show one member another person's words (`read`, `shared`) make the app ask the owner before letting someone in. The owner can change that, and can remove a member, which ends their access at once and keeps their entries.
- Other members see only a first name. Email is visible to the owner only.
- Not now: member photo uploads, roles, invitations, passwords or phone codes.
