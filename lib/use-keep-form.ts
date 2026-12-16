// A form hook that keeps what the person typed when the server answers with an error (React would otherwise clear it).

"use client";


import { useActionState, useTransition, type FormEvent } from "react";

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
