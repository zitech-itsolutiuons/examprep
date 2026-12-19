# ExamPrep Offline

This is the standalone Expo/React Native app. The existing Next.js website stays at the repository root and remains the online resource source; this app is not a wrapper around the website.

Run the app preview from this folder:

```powershell
npm install
npm run start
```

For a browser preview of the same mobile UI, run `npm run web`.

First-time launches show a three-display welcome carousel. Users can swipe between the displays or skip it; completion is saved on the device so the welcome carousel does not appear again.

The app validates an administrator-issued download token against the configured ExamPrep website, lists published subjects for that token's department, downloads a question pack, and saves packs and practice history in on-device storage. Practice answers and results are never sent to the website. The app defaults to `https://examsprep-zed.vercel.app`. The Downloads page also offers **Use another server link**, which focuses the server field so an administrator can replace the hosted address with another deployed HTTPS server.

The Downloads page focuses on the connection, token, and pack download flow. A token that authorizes successfully is saved on the device and restored on the next sync, so the user does not need to enter it again. Below it, saved packs show only each subject name and question count, with one button to open Subjects and start practicing.

The Profile page stores a learner's name, department, and selected profile picture on the device. The profile circle previews the name initial live while editing and switches to the selected picture immediately. The top app-bar avatar shares this live profile state, opens Profile when tapped, and restores the saved picture or initial after reload. After saving, the details are shown in a read-only profile card; the form appears only after choosing **Edit Profile**. Profile details and pictures are not uploaded or synced.

The app starts with no placeholder subjects. Home and Subjects show a bold **No subjects yet** state until the server catalog is authorized and question packs are downloaded.

Practice uses a full-set flow: submit whenever ready, even with unanswered questions. Review keeps the same question-and-options layout, marks each question correct, incorrect, or unanswered, and shows its explanation. Correctness is not revealed while answering. Use **Jump** between **Prev** and **Next** to open the question picker, which marks each question's status. Submitted attempts save a local snapshot of the questions and answers so learners can reopen them from **Progress → Your attempts**. Attempts made before answer snapshots were added retain their score, but cannot be reopened for answer review.

Administrators issue and revoke app download tokens from **Admin → Departments & access**. Each token is reusable for 30 days on the first app installation that authorizes it, department-scoped, stored hashed by the server, and shown only once. A second installation cannot use the same token. The existing one-time student access codes are separate and do not authorize app downloads.

For the review dataset, `npm run db:seed:offline-demo` adds one demo department, one published math subject, and six questions. It is idempotent, requires an existing active administrator, and creates neither users nor download tokens. It writes to the database selected by `scripts/env.ts`, so check the configured target before running it.

The website exposes these bearer-token endpoints:

- `GET /api/offline/health` — resource API availability.
- `GET /api/offline/subjects` — published subjects with active question counts for the token's department.
- `GET /api/offline/packs/{subject-slug}` — active questions, answer options, explanations, and correct answers required for offline review.

The question-pack endpoint intentionally includes answer keys because the app must grade locally while offline. Keep the download token private and revoke it from the admin page if it is exposed. Downloaded packs remain on the device even if their server token is later revoked.

The Android application ID and EAS cloud-build setup remain for a later release phase; no EAS cloud build has been started.
