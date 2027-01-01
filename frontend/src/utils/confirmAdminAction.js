import Swal from "sweetalert2";

export async function confirmAdminAction({
  title,
  text,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  danger = false,
}) {
  const result = await Swal.fire({
    icon: danger ? "warning" : "question",
    title,
    text,
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
  });
  return result.isConfirmed;
}
