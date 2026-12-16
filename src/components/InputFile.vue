<script setup>
import { useToast } from '@/composables/useToast'
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
    modelValue: {
        type: [File, Object, null],
        default: null
    },
    initialPreview: {
        type: String,
        default: null
    },
    inputId: {
        type: String,
        default: 'file-input'
    },
    label: {
        type: String,
        default: ''
    },
    placeholder: {
        type: String,
        default: 'Pilih Gambar (Max 2MB)'
    },
    accept: {
        type: String,
        default: 'image/png, image/jpeg, image/webp'
    },
    maxSizeMB: {
        type: Number,
        default: 2
    },
    required: {
        type: Boolean,
        default: false
    },
    disabled: {
        type: Boolean,
        default: false
    },
    error: {
        type: [String, Array],
        default: ''
    }
})

const emit = defineEmits(['update:modelValue', 'remove'])

const { addToast } = useToast()
const imagePreview = ref(props.initialPreview)

watch(
    () => props.initialPreview,
    (newVal) => {
        if (!props.modelValue) {
            imagePreview.value = newVal
        }
    }
)

watch(
    () => props.modelValue,
    (newFile) => {
        if (!newFile && !props.initialPreview) {
            revokeBlob()
            imagePreview.value = null
        }
    }
)

function revokeBlob() {
    if (imagePreview.value && imagePreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview.value)
    }
}

function onFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > props.maxSizeMB * 1024 * 1024) {
        addToast(`Ukuran file maksimal ${props.maxSizeMB}MB!`, 'danger')
        e.target.value = ''
        return
    }

    const allowedTypes = props.accept.split(',').map((t) => t.trim())
    if (!allowedTypes.includes(file.type)) {
        addToast('Format gambar harus JPG, PNG, atau WEBP!', 'danger')
        e.target.value = ''
        return
    }

    revokeBlob()
    imagePreview.value = URL.createObjectURL(file)
    emit('update:modelValue', file)
}

function removeImage() {
    if (props.initialPreview && !props.modelValue) {
        emit('remove')
        return
    }

    revokeBlob()
    imagePreview.value = null
    emit('update:modelValue', null)
    emit('remove')
}

onBeforeUnmount(() => {
    revokeBlob()
})
</script>

<template>
    <div class="field" :class="{ 'has-error': Array.isArray(error) ? error.length > 0 : !!error }">
        <label v-if="label" :for="inputId">
            {{ label }} <span v-if="required" class="required">*</span>
        </label>

        <div v-if="!imagePreview" class="file-dropzone">
            <input :id="inputId" type="file" :accept="accept" :disabled="disabled" @change="onFileChange" />
            <span><i class="bi bi-cloud-arrow-up"></i> {{ placeholder }}</span>
        </div>

        <div v-else class="image-preview-box">
            <img :src="imagePreview" alt="Preview Gambar" />
            <button type="button" class="btn-remove-image" :disabled="disabled" @click="removeImage">
                <i class="bi bi-trash"></i> Hapus
            </button>
        </div>

        <span v-if="Array.isArray(error) ? error.length > 0 : !!error" class="error-message">
            {{ Array.isArray(error) ? error.join('. ') : error }}
        </span>
    </div>
</template>

<style scoped>
.field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-family: 'Poppins', sans-serif;
    margin-bottom: 16px;
}

label {
    font-size: 16px;
}

.required {
    color: #e53935;
}

.error-message {
    font-family: 'Poppins', sans-serif;
    font-size: 12px;
    color: #e53935;
}

.file-dropzone {
    position: relative;
    border: 1.5px dashed #ccc;
    border-radius: 8px;
    padding: 16px;
    text-align: center;
    font-size: 13px;
    color: #666;
    cursor: pointer;
    background-color: #fafafa;
    transition: border-color 0.2s;
}

.has-error .file-dropzone {
    border-color: #dc2626;
    background-color: #fef2f2;
}

.file-dropzone:hover {
    border-color: var(--primary, #ff5700);
}

.file-dropzone input[type="file"] {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    width: 100%;
    height: 100%;
}

.image-preview-box {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    background: #f9f9f9;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

.image-preview-box img {
    max-width: 100%;
    max-height: 150px;
    object-fit: contain;
    border-radius: 6px;
}

.btn-remove-image {
    background: #fee2e2;
    color: #dc2626;
    border: none;
    padding: 5px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
}
</style>