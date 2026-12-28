# AI progress feedback

Use a visible Telegram message for work that can take more than a moment. Callback toasts (`callback_query.answer`) are insufficient because they are easy to miss and disappear.

Recommended contract:

- Start before the blocking AI call: `⏳ В процессе… AI размечает фото. Бот не завис — это может занять до минуты.`
- Keep the returned message object.
- On success, delete it or replace it with the result/next UI.
- On failure, edit it to the actionable error instead of leaving a permanent optimistic status.

Apply this separately to upload-time vision tagging, explicit card reanalysis, and idea generation. Add a focused regression test for the shared status copy/contract, then run the full suite and manually exercise one Telegram path after restarting the single supervisor.