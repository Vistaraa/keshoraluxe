"use client";

import { useActionState, useTransition } from "react";

/**
 * Like useActionState, but submits via onSubmit instead of <form action>.
 * React 19 resets a <form action> after every submit, which would wipe what the
 * admin typed whenever validation fails. This keeps their input on errors.
 */
export function useFormAction<S>(action: (prev: Awaited<S>, form: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action, initial);
  const [, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    start(() => dispatch(form));
  };
  return [state, onSubmit, pending] as const;
}
