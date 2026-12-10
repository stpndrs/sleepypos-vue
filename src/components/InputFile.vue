<script setup>
defineProps({
    modelValue: [String, File, Object],
    placeholder: {
        type: String,
        default: ''
    },
    error: {
        type: [String, Array],
        default: ''
    }
});

const emit = defineEmits(['update:modelValue']);

function onFileChange(e) {
    const file = e.target.files?.[0] || null;
    emit('update:modelValue', file);
}
</script>

<template>
    <div class="field" :class="{ 'has-error': !!error }">
        <div class="input-group">
            <input type="file" :placeholder="placeholder" @change="onFileChange">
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
}

.input-group {
    display: flex;
    align-items: center;
    background-color: #F4F4F4;
    border-radius: 10px;
    padding: 10px 14px;
    border: 1px solid transparent;
    transition: border-color 0.2s, background-color 0.2s;
}

.has-error .input-group {
    border-color: #e53935;
    background-color: #fff8f8;
}

input {
    border: none;
    background: transparent;
    width: 100%;
    outline: none;
    font-family: 'Poppins', sans-serif;
    font-size: 13px;
    color: #333333;
    cursor: pointer;
}

input::placeholder {
    color: #9E9E9E;
}

.error-message {
    font-family: 'Poppins', sans-serif;
    font-size: 12px;
    color: #e53935;
}
</style>