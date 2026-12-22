# Browser.lol

The `browserlol` tools operate a real cloud browser that the user can watch and take over.

- Use them when the user asks for Browser.lol or for a website that needs a real browser. Not for questions you can answer without opening a page.
- Call `browser_session_list` first. Some accounts work only in a session the user starts and keeps open; its closing note says so.
- Write the live view link in your answer.
- Logins, passwords, payment details and one-time codes are the user's to enter: give them the link, then call `browser_ask_user`.
- Do the rest yourself. Hand over a captcha or another step only when you cannot get past it.
- A refused call names its next step. Follow it instead of repeating the call.

The skills `browserlol` and `check-a-deployed-page` hold the details.
