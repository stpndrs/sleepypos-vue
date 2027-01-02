<script setup>
import Button from './Button.vue';

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    title: {
        type: String,
        default: 'Konfirmasi'
    },
    message: {
        type: String,
        default: 'Apakah Anda yakin ingin melanjutkan tindakan ini?'
    },
    confirmText: {
        type: String,
        default: 'Ya, Lanjutkan'
    },
    cancelText: {
        type: String,
        default: 'Batal'
    },
    confirmVariant: {
        type: String,
        default: 'primary-solid' // 'primary' | 'primary-solid' | 'danger' | 'border-danger' | 'default'
    },
    loading: {
        type: Boolean,
        default: false
    },
    closeOnBackdrop: {
        type: Boolean,
        default: true
    }
});

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel']);

const close = () => {
    if (props.loading) return;
    emit('update:modelValue', false);
    emit('cancel');
};

const handleConfirm = () => {
    if (props.loading) return;
    emit('confirm');
};

const handleBackdropClick = () => {
    if (props.closeOnBackdrop) {
        close();
    }
};
</script>

<template>
    <Teleport to="body">
        <Transition name="fade">
            <div v-if="modelValue" class="modal-backdrop" @click.self="handleBackdropClick">
                <div class="modal-card" role="dialog" aria-modal="true">
                    <div class="modal-header">
                        <h3>{{ title }}</h3>
                    </div>

                    <div class="modal-body">
                        <slot>
                            <p>{{ message }}</p>
                        </slot>
                    </div>

                    <div class="modal-footer">
                        <Button variant="default" :disabled="loading" @click="close">
                            {{ cancelText }}
                        </Button>

                        <Button :variant="confirmVariant" :disabled="loading" @click="handleConfirm">
                            {{ loading ? 'Memproses...' : confirmText }}
                        </Button>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<style scoped>
.modal-backdrop {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    padding: 16px;
}

.modal-card {
    background: #ffffff;
    border-radius: 12px;
    width: 100%;
    max-width: 400px;
    padding: 24px;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
    font-family: 'Poppins', sans-serif;
}

.modal-header h3 {
    margin: 0 0 8px 0;
    font-size: 16px;
    font-weight: 600;
    color: #1a1a1a;
}

.modal-body p {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: #555555;
}

.modal-footer {
    margin-top: 24px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}

.fade-enter-active .modal-card,
.fade-leave-active .modal-card {
    transition: transform 0.2s ease;
}

.fade-enter-from .modal-card,
.fade-leave-to .modal-card {
    transform: scale(0.95);
}
</style>