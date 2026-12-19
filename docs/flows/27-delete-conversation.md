# 27. Delete a conversation

**Starts at:** the student chooses "Delete conversation" in the Recents menu · **Ends at:** the conversation is erased (hard) or hidden (soft)

Files: 72 `components/chat/conversation-list.tsx`, 103 `components/chat/delete-conversation-dialog.tsx`, 27 `lib/chat/actions.ts` (`deleteConversation`), 83 `lib/chat/deletion.ts`.

1. **(browser)** The "…" menu opens a confirmation dialog (File 103). If the conversation is flagged, the dialog says a summary may stay available to the campus counselors.
2. **(server)** `deleteConversation` checks the role and runs **one transaction**. It locks the conversation and its messages (`SELECT ... FOR UPDATE`) so no message can arrive half-way.
3. **(server)** File 83 `decideDeletion` answers `soft` when any of these is true: the conversation is flagged, has a `MEDIUM/HIGH` message, is linked to a case, was read by a counselor, or the last student message is less than 120 seconds old (the AI may still be working). Otherwise `hard`.
4. **soft:** `deletedAt` is set. It disappears from the student's list but a counselor of an active case can still read it.
5. **hard:** agent runs of its messages lose their message link and output (the token numbers stay for cost reports), the mood records and messages are deleted, then the conversation.
6. **(server)** Audit row `CONVERSATION_DELETED` with the mode, then the memory is rebuilt (flow 29) without that conversation.
