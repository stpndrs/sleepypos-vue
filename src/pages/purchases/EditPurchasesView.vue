<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import axios from 'axios';
import InputDate from '@/components/InputDate.vue';
import InputFile from '@/components/InputFile.vue';
import Button from '@/components/Button.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useRoute } from 'vue-router';
import { useToast } from '@/composables/useToast.js';

const route = useRoute();
const { addToast } = useToast();

let nextItemId = 1;

function createItem() {
    return {
        id: nextItemId++,
        detailId: null,
        description: '',
        price: null,
        quantity: null,
        unit: '',
        image: null,
        imagePath: null,
    };
}

const form = reactive({
    code: '',
    buyerName: '',
    paymentProof: null,
    total: null,
    date: '',
    note: '',
    items: [createItem()],
});

const unitOptions = ['kg', 'pcs', 'mg', 'g', 'pack'];
const isSubmitting = ref(false);
const existingProofPath = ref(null);
const uploadedProof = ref({ filename: null, path: null });
let originalProofFile = null;
const originalImageFiles = new Map();
const uploadedFiles = [];

function resolveImageUrl(path) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${path}`;
}

async function loadPurchase() {
    const id = route.params.id;
    if (!id) return;

    originalProofFile = null;
    originalImageFiles.clear();
    uploadedFiles.length = 0;

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/purchases/${id}`);
        const data = response.data.data.items || response.data.data;

        form.code = data.code || '';
        form.buyerName = data.buyerName || '';
        form.total = data.totalPayyed;
        form.date = data.date ? new Date(data.date).toISOString().slice(0, 10) : '';
        form.note = data.notes || '';
        existingProofPath.value = data.paymentProof || null;
        originalProofFile = data.paymentProof?.split('/').pop() || null;
        form.paymentProof = null;

        form.items = (data.purchasingDetails || []).map((detail) => {
            const filename = detail.productImage?.split('/').pop() || null;
            if (detail.id && filename) originalImageFiles.set(detail.id, filename);
            return {
                id: nextItemId++,
                detailId: detail.id,
                description: '-',
                price: detail.price,
                quantity: detail.quantity,
                unit: detail.units,
                image: null,
                imagePath: detail.productImage || null,
            };
        });

        if (form.items.length === 0) form.items = [createItem()];
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil detail pembelian', 'danger');
        console.error('Gagal mengambil detail pembelian:', error);
    }
}

function addItem() {
    form.items.push(createItem());
}

function removeItem(id) {
    if (form.items.length === 1) return;
    form.items = form.items.filter((item) => item.id !== id);
}

function getSubtotal(item) {
    return (item.price || 0) * (item.quantity || 0);
}

async function uploadProof() {
    if (uploadedProof.value.path) return uploadedProof.value.path;
    if (!form.paymentProof) return existingProofPath.value;

    const formData = new FormData();
    formData.append('paymentProof', form.paymentProof);
    const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/purchases/upload-proof`, formData);
    uploadedFiles.push({ endpoint: 'remove-proof', filename: res.data.data.filename });
    uploadedProof.value = { filename: res.data.data.filename, path: res.data.data.path };
    return uploadedProof.value.path;
}

function handleRemoveProof() {
    existingProofPath.value = null;
    form.paymentProof = null;
    uploadedProof.value = { filename: null, path: null };
}

async function uploadItemImage(item) {
    if (item.image) {
        const formData = new FormData();
        formData.append('productImage', item.image);
        const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/purchases/upload-product-image`, formData);
        uploadedFiles.push({ endpoint: 'remove-product-image', filename: res.data.data.filename });
        item.imagePath = res.data.data.path;
        return item.imagePath;
    }
    return item.imagePath || null;
}

function handleRemoveItemImage(item) {
    item.image = null;
    item.imagePath = null;
}

async function deleteFiles(files) {
    for (const { endpoint, filename } of files) {
        try {
            await axios.delete(`${import.meta.env.VITE_APP_API_URL}/purchases/${endpoint}`, {
                params: { filename },
            });
        } catch (error) {
            console.error(`Gagal menghapus file ${filename}:`, error);
        }
    }
}

function staleFiles(paymentProof, purchasingDetails) {
    const stale = [];
    if (originalProofFile && paymentProof?.split('/').pop() !== originalProofFile) {
        stale.push({ endpoint: 'remove-proof', filename: originalProofFile });
    }
    for (const [detailId, filename] of originalImageFiles) {
        const detail = purchasingDetails.find((row) => row.id === detailId);
        if (detail?.productImage?.split('/').pop() !== filename) {
            stale.push({ endpoint: 'remove-product-image', filename });
        }
    }
    return stale;
}

async function submitForm() {
    if (!form.code || !form.date || form.items.some((item) => !item.unit || !item.quantity)) {
        alert('Kode, tanggal pembelian, satuan, dan jumlah wajib diisi');
        return;
    }

    isSubmitting.value = true;
    uploadedFiles.length = 0;
    try {
        const paymentProof = await uploadProof();

        const purchasingDetails = [];
        for (const item of form.items) {
            const productImage = await uploadItemImage(item);
            purchasingDetails.push({
                ...(item.detailId ? { id: item.detailId } : {}),
                price: Number(item.price) || 0,
                quantity: Number(item.quantity) || 0,
                units: item.unit,
                subtotal: getSubtotal(item),
                productImage,
            });
        }

        const payload = {
            code: form.code,
            buyerName: form.buyerName || undefined,
            totalPayyed: Number(form.total) || 0,
            paymentProof: paymentProof || undefined,
            date: form.date ? new Date(form.date).toISOString() : undefined,
            notes: form.note || undefined,
            purchasingDetails,
        };

        const res = await axios.put(`${import.meta.env.VITE_APP_API_URL}/purchases/${route.params.id}`, payload);
        await deleteFiles(staleFiles(paymentProof, purchasingDetails));
        addToast(res.data.message || 'Pembelian berhasil diperbarui', 'success');
        router.push({ name: 'purchases-view' });
    } catch (error) {
        await deleteFiles(uploadedFiles);
        uploadedProof.value = { filename: null, path: null };
        addToast(error.response?.data?.message || 'Gagal memperbarui pembelian', 'danger');
        console.error('Gagal memperbarui pembelian:', error.response || error);
    } finally {
        isSubmitting.value = false;
    }
}

function cancel() {
    router.push({ name: 'purchases-view' });
}

watch(() => route.params.id, loadPurchase, { immediate: true });
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Edit Pembelian</h1>
            </div>
        </section>

        <section class="data">
            <form class="form" @submit.prevent="submitForm">
                <div class="form-top">
                    <div class="column-left">
                        <InputText
                            v-model="form.code"
                            label="Kode Transaksi"
                            placeholder="Kode transaksi"
                            :disabled="true"
                            required
                        />

                        <InputText
                            v-model="form.buyerName"
                            label="Nama Pembeli"
                            placeholder="Nama pembeli barang"
                            required
                        />

                        <InputText
                            v-model="form.total"
                            label="Total pembayaran"
                            type="number"
                            min="0"
                            placeholder="Total pembayaran"
                            required
                        />

                        <div class="field">
                            <label> Tanggal Pembelian <span class="required">*</span> </label>
                            <InputDate v-model="form.date" required />
                        </div>
                    </div>

                    <div class="column-right">
                        <div class="field">
                            <label> Bukti Pembayaran <span class="required">*</span> </label>
                            <InputFile
                                v-model="form.paymentProof"
                                :initial-preview="resolveImageUrl(existingProofPath)"
                                placeholder="Upload bukti pembayaran"
                                accept="image/png, image/jpeg, image/webp"
                                @remove="handleRemoveProof"
                            />
                        </div>

                        <div class="field field-grow">
                            <label for="note">Catatan</label>
                            <textarea
                                id="note"
                                v-model="form.note"
                                placeholder="Catatan"
                            ></textarea>
                        </div>
                    </div>
                </div>

                <div class="items">
                    <div class="btn-add">
                        <Button variant="primary-solid" @click="addItem">Tambah Item +</Button>
                    </div>

                    <div v-for="item in form.items" :key="item.id" class="item-row">
                        <InputText
                            v-model="item.description"
                            label="Keterangan"
                            placeholder="Keterangan pembelian"
                            required
                        />

                        <InputText
                            v-model="item.price"
                            label="Harga produk"
                            type="number"
                            min="0"
                            placeholder="Harga per satuan"
                            required
                        />

                        <InputText
                            v-model="item.quantity"
                            label="Quantity"
                            type="number"
                            min="1"
                            placeholder="Quantity barang"
                            required
                        />

                        <div class="field">
                            <label> Satuan <span class="required">*</span> </label>
                            <SelectInput
                                v-model="item.unit"
                                placeholder="Pilih Satuan"
                                :options="unitOptions"
                            />
                        </div>

                        <div class="field">
                            <label :for="`subtotal-${item.id}`">
                                Subtotal <span class="required">*</span>
                            </label>
                            <input
                                :id="`subtotal-${item.id}`"
                                :value="getSubtotal(item)"
                                type="number"
                                placeholder="Subtotal"
                                readonly
                            />
                        </div>

                        <div class="field">
                            <label> Gambar Produk </label>
                            <InputFile
                                v-model="item.image"
                                :initial-preview="resolveImageUrl(item.imagePath)"
                                placeholder="Upload gambar produk"
                                accept="image/png, image/jpeg, image/webp"
                                @remove="handleRemoveItemImage(item)"
                            />
                        </div>

                        <button
                            type="button"
                            class="btn-remove"
                            :disabled="form.items.length === 1"
                            aria-label="Hapus item"
                            @click="removeItem(item.id)"
                        >
                            &times;
                        </button>
                    </div>
                </div>

                <div class="form-actions">
                    <Button variant="primary-solid" type="submit" :disabled="isSubmitting">
                        {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
                    </Button>
                    <Button variant="border-primary" @click="cancel">Batalkan</Button>
                </div>
            </form>
        </section>
    </div>
</template>

<style scoped>
.page-title {
    font-weight: 700;
    margin: 16px 0 24px;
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
    min-width: 0;
}

.field-grow {
    flex: 1;
}

.items {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.item-row {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr)) auto;
    gap: 20px;
    align-items: end;
}

.form-actions {
    display: flex;
    gap: 12px;
}

label {
    font-size: 16px;
}

.required {
    color: #e53935;
}

input,
textarea {
    width: 100%;
    box-sizing: border-box;
    height: 48px;
    padding: 0 16px;
    background: #f3f3f3;
    border: 1px solid #d9d9d9;
    border-radius: 12px;
    font-family: 'Poppins', sans-serif;
    font-size: 14px;
}

textarea {
    flex: 1;
    min-height: 120px;
    padding: 12px 16px;
    resize: none;
}

input::placeholder,
textarea::placeholder {
    color: #8a8a8a;
}

input[readonly] {
    cursor: default;
}

.btn-add {
    size: 30%;
}

.btn-remove {
    width: 32px;
    height: 48px;
    background: transparent;
    border: none;
    font-size: 22px;
    color: #a79090;
    cursor: pointer;
}

.btn-remove:disabled {
    visibility: hidden;
}

@media (max-width: 991.98px) {
    .form-top {
        grid-template-columns: 1fr;
    }

    .item-row {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .btn-remove {
        grid-column: 1 / -1;
        justify-self: end;
        height: 32px;
    }
}
</style>
