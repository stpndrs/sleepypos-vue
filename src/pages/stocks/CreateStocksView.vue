<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputDate from '@/components/InputDate.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

const { addToast } = useToast();

const form = reactive({
    productId: '',
    productUnit: '',
    quantity: '',
    date: '',
    notes: '',
});

const productsList = ref([]);
const errors = ref({});
const isSubmitting = ref(false);

const productOptions = computed(() =>
    productsList.value.map((p) => ({
        value: p.id,
        label: `${p.code} - ${p.name}`,
    })),
);

watch(
    () => form.productId,
    (selectedId) => {
        const selected = productsList.value.find((p) => p.id === selectedId);
        form.productUnit = selected ? selected.unit : '';
    },
);

async function fetchProducts() {
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/products`, {
            params: { page: 1, limit: 100 },
        });
        productsList.value = response.data.data?.items || [];
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil daftar produk', 'danger');
        console.error('Gagal mengambil daftar produk:', error);
    }
}

async function submitForm() {
    errors.value = {};
    isSubmitting.value = true;

    try {
        const payload = {
            productId: form.productId,
            stock: form.quantity !== '' && form.quantity !== null ? Number(form.quantity) : null,
            datetime: form.date,
            notes: form.notes.trim() || undefined,
        };

        const response = await axios.post(`${import.meta.env.VITE_APP_API_URL}/stocks`, payload);
        addToast(response.data.message || 'Stok produk berhasil ditambah', 'success');
        router.push({ name: 'stocks-view' });
    } catch (error) {
        if (error.response?.status === 400) {
            errors.value = error.response.data.errors || {};
        }
        addToast(error.response?.data?.message || 'Gagal menambah stok produk', 'danger');
        console.error('Gagal menambah stok:', error);
    } finally {
        isSubmitting.value = false;
    }
}

function cancel() {
    router.push({ name: 'stocks-view' });
}

onMounted(fetchProducts);
</script>

<template>
    <div class="page">
        <section class="button-back">
            <BackLink label="Lihat riwayat stok" routeName="stocks-view" variant="primary" />
        </section>

        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Tambah Stok</h1>
            </div>
        </section>

        <section class="data">
            <form class="form" @submit.prevent="submitForm">
                <div class="form-top">
                    <div class="column-left">
                        <SelectInput
                            v-model="form.productId"
                            label="Pilih produk"
                            placeholder="Pilih produk"
                            :options="productOptions"
                            :required="true"
                            :error="errors.productId"
                        />
                        <InputText
                            v-model="form.quantity"
                            label="Kuantitas"
                            placeholder="Jumlah stok"
                            type="number"
                            :min="1"
                            :required="true"
                            :error="errors.stock"
                        />
                        <InputText
                            v-model="form.productUnit"
                            label="Satuan"
                            placeholder="Otomatis mengikuti produk"
                            :isDisabled="true"
                        />
                    </div>

                    <div class="column-right">
                        <div class="field">
                            <label>Tanggal <span class="required">*</span></label>
                            <InputDate v-model="form.date" :error="errors.datetime" />
                        </div>

                        <InputText
                            v-model="form.notes"
                            label="Catatan"
                            placeholder="Catatan"
                            type="textarea"
                            :error="errors.notes"
                        />
                    </div>
                </div>

                <div class="btn-group">
                    <Button type="submit" variant="primary-solid" :disabled="isSubmitting">
                        {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
                    </Button>
                    <Button type="button" variant="border-primary" :disabled="isSubmitting" @click="cancel">
                        Batalkan
                    </Button>
                </div>
            </form>
        </section>
    </div>
</template>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
}

.button-back {
    height: 35px;
    align-content: center;
}

.form {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 20px;
    background: #fff;
    border: 1px solid #e6e6e6;
    border-radius: 12px;
    font-family: 'Poppins', sans-serif;
}

.form-top {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
}

.column-left,
.column-right {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.field {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.field label {
    font-family: 'Poppins', sans-serif;
    font-size: 16px;
}

.required {
    color: #e53935;
}

@media (max-width: 991.98px) {
    .form-top {
        grid-template-columns: 1fr;
    }
}
</style>