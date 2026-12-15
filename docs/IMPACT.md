# MIMO Impact applications

How people apply to **MIMO for Good** and **MIMO Grants**, how applications are reviewed, and how to run it.

Schema: `supabase/migrations/20261218090000_impact.sql`. Shared client definitions: `src/lib/impact.ts`.

## Current state

- Both programmes are **closed**. The apply pages say so, and the database refuses submissions.
- There are **no reviewers**.
- **No emails are sent.** MIMO has no email infrastructure for the app; the Brevo SMTP settings belong to Supabase Auth and only send sign-in emails. The confirmation screen says plainly that no email was sent. Applicants follow their application on **My applications**, and reviewers can email applicants by hand from contact@historycheck.net.
- The site is static (GitHub Pages), so there is no server of ours. The browser talks to Supabase with the publishable key, and every rule is enforced inside Postgres.

## Running it (Supabase SQL Editor, as the database owner)

```sql
-- Add or remove a reviewer (they need a MIMO account first)
select mimo_admin.set_impact_reviewer('person@example.com', true);
select mimo_admin.set_impact_reviewer('person@example.com', false);

-- Open or close a programme
select mimo_admin.set_impact_programme('for_good', true);
select mimo_admin.set_impact_programme('grants', true);

-- Audit log of the three admin actions: reviewer changes, programme switches, purges
select * from mimo_admin.impact_admin_log order by at desc;
```

These functions live in `mimo_admin`, a schema the website's API can't reach. The website, `anon`, `authenticated` and `service_role` all have their execute rights revoked.

Once a programme is open, reviewers work at `/account/reviews/`. The link appears in the account sidebar and on the Overview page, but only for reviewers.

## Database structure

| Table | Holds | Who can read |
| --- | --- | --- |
| `impact_programmes` | the open/closed switch for each programme | everyone (it's public information) |
| `impact_applications` | reference (`FG-XXXXXX` / `GR-XXXXXX`), programme, user, status, contact name, contact email, country, title, `answers` (jsonb), `submission_key`, dates | the applicant (own rows); reviewers (all) |
| `impact_messages` | messages between MIMO and the applicant | the applicant (own); reviewers |
| `impact_reviews` | the shortlist flag | reviewers only |
| `impact_events` | history: submitted, status changes, shortlist, internal notes, messages, replies, and who did each | reviewers only |
| `mimo_admin.impact_reviewers` | reviewer accounts | nobody through the API |
| `mimo_admin.impact_admin_log` | admin audit log | nobody through the API |

- **Statuses:** `submitted`, `under_review`, `more_info`, `approved`, `rejected`. Applicants see "Not selected" instead of "Rejected".
- **What happens on deletion:**
  - Withdrawing an application, or deleting the account, deletes the application. Its messages, review data and history go with it (`on delete cascade`).
  - When a reviewer's account is deleted, their entries in the history stay, with no link to them (`actor` becomes null).

## Access rules

- **No direct writes.** `anon` and `authenticated` have SELECT only, with RLS on. Every change goes through a `SECURITY DEFINER` function with `search_path = ''`:
  - `impact_submit(programme, submission_key, payload)`:
    - requires sign-in and a confirmed email, and the programme must be open;
    - checks every field and length on the server, and accepts only the known fields;
    - requires the three confirmations: age 18+, no guarantee, data use;
    - allows 5 submissions a day, and one open For Good application per account;
    - for Grants, allows no open duplicate of a project name and at most 3 open projects;
    - takes a per-user lock, so parallel requests can't race past these checks;
    - copies the contact email from `auth.users`; any email sent from the browser is ignored.
  - `impact_reply(id, body)`: the applicant can reply only on their own open applications. Answering a request for more information moves the status back to "Under review".
  - `impact_withdraw(id)`: deletes the caller's own application immediately.
  - `impact_review(id, status, shortlisted, note, message)`:
    - the caller must be a reviewer, and can't review their own application;
    - `submitted` can't be set; `more_info` needs a message to the applicant;
    - every change is written to `impact_events`.
- **Duplicates:** `submission_key` is unique. A retry with the same key, from a double click or a lost response, returns the application that already exists.
- **Nothing is automatic:**
  - No code path approves or rejects an application.
  - Approval only records the decision. It doesn't change the plan, create a payment or send anything.
- **Reviewer access in the UI:**
  - `is_impact_reviewer()` only answers about the caller. The UI uses it just to decide what to show.
  - For anyone who isn't a reviewer, RLS returns no other applicants' rows, and `impact_review` refuses.
- **Uploads:** none. Applicants share links instead. Links must be `http(s)`, with at most 5, and reviewers open them with `rel="noopener noreferrer nofollow"`.

## Workflow

1. The applicant opens `/impact/apply/for-good/` or `/impact/apply/grants/`.
2. If the programme is closed, the page says so and shows no form.
3. Otherwise the applicant signs in. The form has 4 steps plus a review step, with a progress bar. The draft is kept in sessionStorage.
4. They tick the confirmations and submit. The confirmation screen shows the reference, the date and what happens next, says "no email sent", and links to email us with the reference.
5. **My applications** (`/account/applications/`) shows the status, messages, a reply box (while the application is open) and a withdraw button.
6. The reviewer can filter, shortlist, write internal notes, message the applicant, ask for more information, approve or reject. Approve and reject need a confirmation, and everything is logged.

## Retention

- A daily `pg_cron` job (`mimo-impact-retention`, 03:17 UTC) runs `mimo_admin.purge_impact()`. It deletes:
  - rejected applications 12 months after the decision;
  - approved applications 24 months after the decision.
- This session installed the `pg_cron` extension to run that job. It's reversible:
  ```sql
  select cron.unschedule('mimo-impact-retention');
  drop extension pg_cron;
  ```
- Open applications are kept until there's a decision, a withdrawal or an account deletion.

## Minors

- Applicants must be 18 or older, which they confirm on the form. No date of birth is collected.
- Under-18s with a project apply through a parent, guardian, teacher or school, who becomes the applicant and contact.
- The form and the guidelines ask people not to include personal details about children.
- MIMO accounts need age 16+ (Terms), so this keeps minors out of the application data itself.

## Needs the owner's review before opening

- The eligibility criteria, selection guidelines and "what approval means" on `/impact/guidelines/`. These are drafts written from the Impact page.
- The retention periods (12 and 24 months), and the Privacy Policy's new "MIMO Impact applications" section, including the legal bases: Art. 6(1)(b) and 6(1)(f). Have both checked legally.
- The rule that mentorship for projects involving under-18s goes through the responsible adult.
- Whether any jurisdiction you'll accept applications from needs more (for example grant tax or reporting rules). This isn't handled.

## Testing done (15 December 2026)

- **Database:** 28 checks in a rolled-back transaction, run as the real test accounts. They covered:
  - the closed programme refusing submissions;
  - idempotent retry and the duplicate rules;
  - validation of confirmations, lengths, choices and links;
  - direct insert and update being refused, and the contact email being taken from the account;
  - reviewer and non-reviewer visibility, and anonymous access being refused;
  - the rules for `more_info` and for setting `submitted`;
  - the reply moving the status back, no replies after a decision, and withdraw permissions.
- **Browser:** 39 checks against a local build talking to the real database, on desktop and iPhone 13. They covered:
  - the full apply flow: validation, focus, the conditional field, the draft surviving a reload, the review step and the confirmation;
  - double-click submit creating one application;
  - the For Good block on a second open application;
  - the applicant and reviewer pages: shortlist, note, more-info request, reply, approve with confirmation;
  - notes hidden from the applicant, and withdraw;
  - no horizontal overflow on mobile, and no console errors.
- Afterwards, all test data was deleted, the test reviewer removed and both programmes closed.
