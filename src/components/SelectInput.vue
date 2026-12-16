<script setup>
import { useId } from 'vue';

const props = defineProps({
    modelValue: String,
    placeholder: {
        type: String,
        default: 'Pilih status'
    },
    options: {
        type: Array,
        default: () => []
    },
    label: {
        type: String,
        default: '',
    },
    required: {
        type: Boolean,
        default: false,
    },
    id: {
        type: String,
        default: '',
    },
    error: {
        type: [String, Array],
        default: ''
    }
});

defineEmits(['update:modelValue']);

const inputId = props.id || useId();
</script>

<template>
    <div class="field" :class="{ 'has-error': !!error }">
        <label v-if="label" :for="inputId">
            {{ label }} <span v-if="required" class="required">*</span>
        </label>
        <select :id="inputId" :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
            <option value="">{{ placeholder }}</option>
            <option v-for="(item, index) in options" :key="index" :value="typeof item === 'object' ? item.value : item"
                :selected="modelValue === (typeof item === 'object' ? item.value : item)">
                {{ typeof item === 'object' ? item.label : item }}
            </option>
        </select>
        <span v-if="Array.isArray(error) ? error.length > 0 : !!error" class="error-message">
            {{ Array.isArray(error) ? error.join('. ') : error }}
        </span>
    </div>
</template>

<style scoped>
.field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

label {
    font-size: 16px;
    font-family: 'Poppins', sans-serif;
}

.required {
    color: #e53935;
}

select {
    outline: 0;
    width: 100%;
    box-sizing: border-box;
    height: 48px;
    padding: 0 16px;
    background: #f3f3f3;
    border: 1px solid #d9d9d9;
    border-radius: 12px;
    font-family: 'Poppins', sans-serif;
    font-size: 14px;
    transition: border-color 0.2s, background-color 0.2s;
}

.has-error select {
    border-color: #e53935;
    background-color: #fff8f8;
}

.error-message {
    font-family: 'Poppins', sans-serif;
    font-size: 12px;
    color: #e53935;
    margin-top: -2px;
}
</style>