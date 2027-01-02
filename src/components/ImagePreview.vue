<script setup>
import { onBeforeUnmount, onMounted } from 'vue';

const props = defineProps({
    modelValue: {
        type: String,
        default: null,
    },
    alt: {
        type: String,
        default: 'Preview gambar',
    },
});

const emit = defineEmits(['update:modelValue']);

function close() {
    emit('update:modelValue', null);
}

function onKeydown(event) {
    if (event.key === 'Escape' && props.modelValue) close();
}

onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
</script>

<template>
    <Teleport to="body">
        <div v-if="modelValue" class="image-overlay" @click.self="close">
            <div class="image-modal">
                <button type="button" class="image-close" aria-label="Tutup" @click="close">
                    &times;
                </button>
                <img :src="modelValue" :alt="alt" />
            </div>
        </div>
    </Teleport>
</template>

<style scoped>
.image-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.image-modal {
    position: relative;
    background-color: #ffffff;
    border-radius: 12px;
    padding: 16px;
    max-width: 80vw;
    max-height: 80vh;
}

.image-modal img {
    display: block;
    max-width: 76vw;
    max-height: 74vh;
    object-fit: contain;
    border-radius: 8px;
}

.image-close {
    position: absolute;
    top: -12px;
    right: -12px;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 50%;
    background-color: #ff6200;
    color: #ffffff;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 0.2s;
}

.image-close:hover {
    background-color: #e05200;
}
</style>
