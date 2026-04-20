let pendingConfirmResolver = null;

function getConfirmElements() {
  return {
    modal: document.getElementById("confirmModal"),
    title: document.getElementById("confirmModalTitle"),
    text: document.getElementById("confirmModalText"),
    icon: document.getElementById("confirmModalIcon"),
    approveBtn: document.getElementById("confirmApproveBtn"),
    cancelBtn: document.getElementById("confirmCancelBtn"),
    closeButtons: document.querySelectorAll("[data-confirm-close]")
  };
}

export function openConfirmPaymentModal({
  title,
  message,
  confirmText = "Confirmă",
  danger = false,
  icon = "?"
}) {
  const { modal, title: titleEl, text, icon: iconEl, approveBtn } = getConfirmElements();

  return new Promise((resolve) => {
    pendingConfirmResolver = resolve;

    if (titleEl) {
      titleEl.textContent = title;
    }

    if (text) {
      text.textContent = message;
    }

    if (approveBtn) {
      approveBtn.textContent = confirmText;
    }

    if (iconEl) {
      iconEl.textContent = icon;
    }

    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.toggle("is-danger", danger);
      modal.setAttribute("aria-hidden", "false");
    }
  });
}

export function closeConfirmPaymentModal(result = false) {
  const { modal } = getConfirmElements();

  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("is-danger");
    modal.setAttribute("aria-hidden", "true");
  }

  if (pendingConfirmResolver) {
    pendingConfirmResolver(result);
    pendingConfirmResolver = null;
  }
}

export function initConfirmPaymentModal() {
  const { modal, approveBtn, closeButtons } = getConfirmElements();

  if (approveBtn && !approveBtn.dataset.bound) {
    approveBtn.addEventListener("click", () => {
      closeConfirmPaymentModal(true);
    });
    approveBtn.dataset.bound = "true";
  }

  closeButtons.forEach((button) => {
    if (button.dataset.bound) return;

    button.addEventListener("click", () => {
      closeConfirmPaymentModal(false);
    });

    button.dataset.bound = "true";
  });

  if (modal && !modal.dataset.boundEscape) {
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.classList.contains("hidden")) {
        closeConfirmPaymentModal(false);
      }
    });

    modal.dataset.boundEscape = "true";
  }
}