<script setup>
import InputDate from './InputDate.vue';

defineProps({
    startDate: String,
    endDate: String,
    label: {
        type: String,
        default: 'Antara tanggal'
    },
    error: {
        type: [String, Array],
        default: ''
    }
});

defineEmits(['update:startDate', 'update:endDate']);
</script>

<template>
    <div class="form-field" :class="{ 'has-error': !!error }">
        <label v-if="label">{{ label }}</label>
        <div class="form-group-range">
            <InputDate :modelValue="startDate" :hasError="!!error"
                @update:modelValue="$emit('update:startDate', $event)" placeholder="Tanggal awal" />
            <span class="range-separator">—</span>
            <InputDate :modelValue="endDate" :hasError="!!error" @update:modelValue="$emit('update:endDate', $event)"
                placeholder="Tanggal akhir" />
        </div>
        <span v-if="Array.isArray(error) ? error.length > 0 : !!error" class="error-message">
            {{ Array.isArray(error) ? error.join('. ') : error }}
        </span>
    </div>
</template>

<style scoped>
.form-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-family: 'Poppins', sans-serif;
}

label {
    font-size: 13px;
    color: #4A4A4A;
    font-weight: 500;
}

.form-group-range {
    display: flex;
    align-items: center;
    gap: 8px;
}

.range-separator {
    color: #BFBFBF;
}

.error-message {
    font-size: 12px;
    color: #e53935;
}
</style>