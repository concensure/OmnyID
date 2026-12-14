# Weekly operator email audit

Observed 14 December 2026 against Oracle source eba731bc9590e48d0d3c044491f74ab426ec94e4.
Worker enabled; recipient concensure@gmail.com. Database receipts show accepted reports for every week from 2 November through 14 December. Cloudflare emailSendingAdaptive, restricted to this recipient, confirms delivered events on 2026-12-06T21:59:52Z and 2026-12-13T21:19:50Z (7 December 08:59 and 14 December 08:19 Australia/Sydney). Both have empty errorCause/errorDetail.

This confirms delivery to Gmail's mail server, not placement in Inbox or that the recipient opened it. No resend, suppression change, credential rotation or recipient change was performed. Gmail search: in:anywhere subject:"OmnyID weekly growth".

Reference: https://developers.cloudflare.com/email-service/observability/logs/ and https://developers.cloudflare.com/email-service/observability/metrics-analytics/ . No credentials or unrelated recipient records retained.

Connected Gmail verification later in the same session confirmed both messages are present in concensure@gmail.com, labelled INBOX and UNREAD (also CATEGORY_PERSONAL). Latest message: https://mail.google.com/mail/u/?authuser=concensure%40gmail.com#all/1a27146cfd8631fd . Previous message: https://mail.google.com/mail/u/?authuser=concensure%40gmail.com#all/1a24d5ef06b3cca2 . No labels or read status were changed. This resolves the earlier inbox-placement uncertainty.
