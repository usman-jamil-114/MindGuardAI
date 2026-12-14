"use client";

// File 34 — lib/use-keep-form.ts
// What it does: a form hook that keeps what the person typed when the server answers with an error (React would
// otherwise clear it).

import { useActionState, useTransition, type FormEvent } from "react";

/**
 * useActionState without React's automatic form reset. A `<form action={fn}>` is cleared after every
 * submit, so a validation error would wipe what the user typed. Submitting through onSubmit keeps it.
 */
export function useKeepForm<S>(action: (prev: S, fd: FormData) => Promise<S>, initial: S) {
  const [state, dispatch, pending] = useActionState(action as never, initial as never) as unknown as [S, (fd: FormData) => void, boolean];
  const [, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    start(() => dispatch(fd));
  };
  return { state, pending, onSubmit };
}
