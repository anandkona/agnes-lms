import Swal from 'sweetalert2';

import { snack } from './snackbar';

/* Small bottom-left snackbar. icon: success | error | warning | info */
export const notify = (title, icon = 'success', message) => snack({ title, type: icon, message });

/* Confirmation dialog for every state-changing action. Returns true when confirmed. */
export async function confirm({ title, text, ok = 'Confirm', danger = false, icon }) {
  const r = await Swal.fire({
    title, text, icon: icon || (danger ? 'warning' : 'question'), showCancelButton: true, confirmButtonText: ok, cancelButtonText: 'Cancel',
    confirmButtonColor: danger ? '#DC2626' : '#6C47FF', reverseButtons: true, focusCancel: danger,
  });
  return r.isConfirmed;
}

/* Run an action; show a success toast or the error message. Returns the result or undefined. */
export async function run(fn, success) {
  try {
    const out = await fn();
    if (success) notify(typeof success === 'function' ? success(out) : success);
    return out ?? true;
  } catch (e) {
    Swal.fire({ icon: 'error', title: 'Could not complete', text: e.message });
    return undefined;
  }
}
