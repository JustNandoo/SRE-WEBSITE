export function adminConfirm(title: string, message: string): Promise<boolean> {
  return new Promise(resolve => {
    const confirm = (window as unknown as {
      showConfirmModal?: (options: { title: string; message: string; onConfirm: () => void; onCancel: () => void }) => void;
    }).showConfirmModal;
    if (confirm) confirm({ title, message, onConfirm: () => resolve(true), onCancel: () => resolve(false) });
    else resolve(window.confirm(message));
  });
}
