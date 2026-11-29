*Use this version if the company mail is on Google Workspace or Gmail. For Microsoft 365 use Q-18 (`Q-18-mail-settings-request.md`); for a cPanel web host use Q-18b (`Q-18b-mail-settings-request-cpanel.md`). The other versions are kept for reference.*

# Request to Accucut IT: mail settings for the Quotation Portal (Google Workspace or Gmail)

**To:** Accucut IT (the person who looks after the company mail)
**From:** [Delivery lead name], Accucut Quotation Portal
**Needed by:** [Needed-by date, to be filled in by the delivery lead when sending]
**Reply to:** [Delivery lead name], by e-mail only (not Jira, GitHub or chat)

## Why we are asking

The portal sends quotation-related e-mail: a new-task alert, an overdue alert, a daily 11:00 AM digest and the password-reset link. We have tested all of it against a dummy mail server. One real test through your real mailbox is still needed (our step 09.08) before we switch e-mail on for everyone. Until that test passes, the portal runs with e-mail off and nothing is sent. Your answers let us do the test without delay once the portal is installed.

We have been told the company mail may be on Google. This page assumes Google Workspace (company addresses on Google) or a Gmail address. If that is wrong, say so in the "Your answer" column and we will adjust.

## How the portal will send

The portal signs in to one mailbox with its address and a password, the way a mail program or a phone does, and sends through Google's outgoing (SMTP) server. In plain words:

- Port 465 means the connection is encrypted from the first moment (SSL/TLS). Port 587 starts as a normal connection and is switched to encrypted before anything is sent.
- The portal never sends in clear text. If the server cannot encrypt the connection, nothing is sent.
- Google no longer accepts an ordinary account password for this kind of sign-in. It accepts an **App Password**: a separate 16-character password that Google generates for one program, which can be cancelled at any time without changing the mailbox's own password. That is what the portal will use.
- The portal can sign in only with a user name and password (an app password counts as one). It has no "Sign in with Google" (OAuth) method. See the note near the end.

## What we need

Please fill in the right-hand column. Write "not applicable" where it does not apply. Where we say "we expect" a value, it is what Google's documentation said when we checked. Please confirm it against your own Admin console, because Google changes these settings from time to time.

| # | What we need | Portal setting | Your answer |
|---|---|---|---|
| 1 | **Sender mailbox.** A dedicated mailbox for the portal that holds no other mail: a Google Workspace user (for example `portal@` followed by your domain), or a Gmail address that is used only for this. Please give us its full address. The "From" address of every message must be this mailbox, or an address set up and verified under "Send mail as" in this mailbox's Gmail settings. Otherwise Google replaces the From address with the mailbox's own. | Sender mailbox, entered in Settings by the Admin | |
| 2 | **Display name** recipients will see, if you want one (for example "Accucut Quotation Portal") | Sender name, entered in Settings by the Admin | |
| 3 | **Replies.** The portal has no separate reply-to setting, so a reply goes to the sender mailbox. Who will read that mailbox, or would you like replies forwarded to a person or group? | | |
| 4 | **Which kind of Google mail is it?** Google Workspace (name the mail domain) or a free Gmail address. This decides the limits in row 11 and whether rows 7, 9 and 13 apply. | | |
| 5 | **SMTP host name.** We expect `smtp.gmail.com`. | `SMTP_HOST` | |
| 6 | **Port and connection security.** We expect 587 with STARTTLS, or 465 with implicit TLS. We would use 587 unless you prefer 465. | `SMTP_PORT` | |
| 7 | **Sign-in by App Password.** We expect `SMTP_AUTH_MODE` to be `password`, using an app password for the mailbox in row 1. Google creates app passwords only when **2-Step Verification is on** for that account, and on a Workspace account only when your administrator has not turned app passwords off. Please confirm: (a) 2-Step Verification is on for this mailbox, and who holds its second step (phone or similar) so that the mailbox is not locked if one person leaves; (b) your Admin console allows app passwords for this account; (c) the account does not use security keys only for 2-Step Verification, and is not enrolled in Google's Advanced Protection Program, because Google may then not offer app passwords at all. | `SMTP_AUTH_MODE` | |
| 8 | **Account user name** that signs in. We expect the full mailbox address from row 1. Not the password. | `SMTP_USER` | |
| 9 | **App password housekeeping.** Please tell us (a) the name you gave the app password (we suggest "Accucut Quotation Portal"), (b) what would cancel it. We believe turning off 2-Step Verification or removing the app password does, and a change of the mailbox's own password may. If so, every send then fails until a new app password is made. (c) Who will make a new one and who will diarise this. We need the answers to these three, not the app password itself. | | |
| 10 | **Outward access.** Can the server that will run the portal reach `smtp.gmail.com` outward on the port in row 6? Please check with whoever manages the network or firewall. | | |
| 11 | **Sending limits.** For a Workspace account, Google's page for this route says about 2,000 messages per user in 24 hours (lower, about 500, for trial accounts). A free Gmail address has a lower limit; we have seen about 500 a day, but we could not confirm it on Google's own pages. Google can change limits without notice. The portal sends at most 25 messages a minute. A daily digest to 50 Engineers, for example, is 50 messages, plus alerts and password-reset mail, so we expect to stay well under. Is there any lower limit that your own policy sets? | | |
| 12 | **Alternative for Workspace only: the SMTP relay service.** Google offers `smtp-relay.gmail.com` (port 587), which an administrator turns on in the Admin console (Apps, Google Workspace, Gmail, Routing) and which accepts mail only from IP addresses you list, or with a Workspace sign-in. It avoids app passwords. Would you prefer it? If so, we will give you the server's public IP address, and please also switch on "Require TLS encryption" in that setting. The portal's no-sign-in mode does not insist on encryption by itself, so our developer would confirm the exact set-up with you before we rely on it. If you do not want it, write "no". | | |
| 13 | **SPF, DKIM and DMARC.** Workspace with your own domain only. If you manage the DNS for the sender domain, are SPF and DKIM set up (the Admin console, Apps, Google Workspace, Gmail, Authenticate email, shows DKIM) and is there a DMARC record, so that mail from this address is not marked as spam or rejected? Write "not applicable" for a gmail.com address. | | |
| 14 | A **test recipient mailbox** that your team controls and that is not a real employee's, for the 09.08 check. | | |

## The password and the app password

**Do not send the app password by e-mail, chat or Jira.** Google shows it once, when it is created, so copy it straight into the server's environment file (`SMTP_PASSWORD`) during installation, by the person who installs it. The mailbox's own password is never needed and must not be sent either. The host name, port and user name (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`) are not secret; send them in your reply to this request. We never need to see the password.

If the app password is ever exposed (for example, pasted into a chat by mistake), cancel it in the Google account at once and make a new one. Nothing else has to change.

## If we cannot get these in time

The rest of the portal does not wait for this. E-mail alerts stay switched off (`FEATURE_EMAIL` stays off) until the real test passes, and the release sign-off would record that e-mail is not yet proven. People who forget a password ask the portal's Admin to reset it, which does not need e-mail.

If your organisation does not allow app passwords at all, tell us now. The portal has no "Sign in with Google" (OAuth) method: its OAuth route works only with Microsoft 365. Adding one for Google (a Google Cloud project and a consent or service-account set-up on your side, and new code on ours) is extra work that we have not sized. The SMTP relay in row 12 is the other way round the problem and may need less. We would rather know now.

Thank you. Please reply to [Delivery lead name] with the filled table.

*Reference for the delivery team: Q-18 (Microsoft 365 version), Q-18b (cPanel version), Q-18c (this Google version), OQ-ARCH-11, STORY-09.08 (AQP-355), architecture section 4.7. The portal's route for this document is `SMTP_AUTH_MODE=password` (`src/server/mail/transport.ts`): implicit TLS on port 465, STARTTLS required on any other port. Google facts checked against Google's own pages on 2026-11-29: the SMTP set-up page (host, ports 465 and 587, app password, 2,000 messages a day), the SMTP relay page (host, port 587, IP or sign-in authentication, optional TLS requirement), the app password page (2-Step Verification needed; may be missing for security-key-only or Advanced Protection accounts) and the less-secure-apps page (basic authentication for SMTP ended in 2025, app passwords and OAuth remain). Unconfirmed: the free Gmail daily limit, the Admin console setting that turns app passwords off, and whether a mailbox password change cancels an app password.*
