<script setup>
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputText from '@/components/InputText.vue';
import ProductCard from '@/components/ProductCard.vue';
import SearchInput from '@/components/SearchInput.vue';
import SelectInput from '@/components/SelectInput.vue';
import { useToast } from '@/composables/useToast.js';
import axios from 'axios';
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute()
const router = useRouter()
const { addToast } = useToast()

const saleId = route.params.id

const searchQuery = ref('')
const selectedCategory = ref('')
const categoryOptions = ref(['makanan', 'minuman', 'Paket'])
const selectedPaymentMethod = ref('')
const paymentMethodOptions = ref(['cash', 'transfer', 'qris'])

// State untuk Bukti Pembayaran
const isUploadingProof = ref(false)
const paymentProofPreview = ref(null)
const uploadedProof = ref({
    filename: null,
    path: null
})

const customerName = ref('')
const customerPhone = ref('')
const transactionCode = ref('')
const subTotal = ref(0)
const discount = ref(0)
const total = ref(0)
const errors = ref({})

const isSummaryOpen = ref(false)

function toggleSummary() {
    isSummaryOpen.value = !isSummaryOpen.value
}

function closeSummary() {
    isSummaryOpen.value = false
}

const selectedItems = ref([])
const products = ref([])

function resolveImageUrl(path) {
    if (!path) return null
    if (path.startsWith('http')) return path
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '')
    return `${baseUrl}${path}`
}

async function fetchProducts() {
    const params = {
        limit: 100000,
        status: true,
    };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    if (selectedCategory.value !== '') {
        params.category = selectedCategory.value;
    }

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/products`, { params });
        const result = response.data.data;

        products.value = result.items.map(item => {
            const inCart = selectedItems.value.find(s => s.productId === item.id)
            const qtyInCart = inCart ? inCart.quantity : 0
            const rawCurrentStock = item.inventories?.[0]?.currentStock ?? 0
            const rawTotalStock = item.inventories?.[0]?.stock ?? 0

            return {
                ...item,
                current_stock: rawCurrentStock,
                stock: rawTotalStock + qtyInCart,
            }
        });
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data produk', 'danger')
        console.error('Gagal mengambil data produk:', error);
    }
}

async function fetchSaleDetail() {
    if (!saleId) return

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/sales/${saleId}`)
        const data = response.data.data.items

        transactionCode.value = data.code || ''
        customerName.value = data.customerName || ''
        customerPhone.value = data.customerPhone || ''
        discount.value = Number(data.discount) || 0
        selectedPaymentMethod.value = data.paymentMethod ? data.paymentMethod.toLowerCase() : ''

        if (data.proofPayment) {
            uploadedProof.value = {
                filename: data.proofPayment.split('/').pop(),
                path: data.proofPayment
            }
            paymentProofPreview.value = resolveImageUrl(data.proofPayment)
        }

        selectedItems.value = (data.saleDetails || []).map(detail => ({
            productId: detail.product?.id || detail.productId,
            quantity: Number(detail.quantity),
            price: Number(detail.unitPrice),
            subtotal: Number(detail.subtotal),
            productUnit: detail.productUnit || detail.product?.unit || 'pcs'
        }))

        calculateSubTotal()
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil detail transaksi', 'danger')
        console.error('Gagal mengambil detail transaksi:', error)
    }
}

async function handleFileChange(event) {
    const file = event.target.files[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
        addToast('Ukuran file maksimal 2MB!', 'danger')
        event.target.value = ''
        return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        addToast('Format gambar harus JPG, PNG, atau WEBP!', 'danger')
        event.target.value = ''
        return
    }

    const formData = new FormData()
    formData.append('paymentProof', file)

    isUploadingProof.value = true
    try {
        const res = await axios.post(`${import.meta.env.VITE_APP_API_URL}/sales/upload-proof`, formData)
        const data = res.data.data

        uploadedProof.value = {
            filename: data.filename,
            path: data.path
        }
        paymentProofPreview.value = URL.createObjectURL(file)

        if (errors.value.paymentProof) {
            delete errors.value.paymentProof
        }
        addToast(res.data.message || 'Bukti pembayaran berhasil diunggah', 'success')
    } catch (err) {
        event.target.value = ''
        addToast(err.response?.data?.message || 'Gagal mengunggah bukti pembayaran', 'danger')
        console.error(err)
    } finally {
        isUploadingProof.value = false
    }
}

function removePaymentProof() {
    uploadedProof.value = { filename: null, path: null }
    if (paymentProofPreview.value && paymentProofPreview.value.startsWith('blob:')) {
        URL.revokeObjectURL(paymentProofPreview.value)
    }
    paymentProofPreview.value = null
}

watch(selectedPaymentMethod, (newVal) => {
    if (newVal === 'cash') {
        removePaymentProof()
    }
    if (errors.value.paymentMethod) {
        delete errors.value.paymentMethod
    }
})

// 2. Submit update dengan mengirimkan filename dan path (proofPayment)
const submit = async (transactionStatus = 'paid') => {
    errors.value = {}
    const method = selectedPaymentMethod.value ? selectedPaymentMethod.value.toLowerCase() : ''

    if (transactionStatus === 'paid' && method && method !== 'cash' && !uploadedProof.value.path) {
        errors.value.paymentProof = ['Bukti pembayaran wajib diunggah untuk metode Transfer/QRIS']
        addToast('Unggah bukti pembayaran untuk metode Transfer/QRIS!', 'danger')
        return
    }

    const payload = {
        code: transactionCode.value,
        customerName: customerName.value,
        customerPhone: customerPhone.value ? String(customerPhone.value) : '',
        totalPrice: Math.round(total.value),
        discount: Math.round(Number(discount.value) || 0),
        paymentMethod: method,
        proofPayment: uploadedProof.value.path,
        fileName: uploadedProof.value.filename,
        status: transactionStatus,
        saleDetails: selectedItems.value.map(item => ({
            productId: item.productId,
            quantity: Number(item.quantity),
            unitPrice: Number(item.price),
            subtotal: Number(item.subtotal),
            productUnit: item.productUnit
        }))
    }

    await axios.put(`${import.meta.env.VITE_APP_API_URL}/sales/${saleId}`, payload)
        .then((res) => {
            addToast(res.data.message || 'Transaksi berhasil diperbarui!', 'success')
            router.push({ name: 'sales-view' })
        })
        .catch(e => {
            if (e.response?.status === 400) {
                errors.value = e.response.data.errors || {}
            }
            addToast(e.response?.data?.message || 'Gagal memperbarui transaksi', 'danger')
            console.error(e.response)
        })
}

onMounted(async () => {
    await fetchSaleDetail()
    await fetchProducts()
})

watch([searchQuery, selectedCategory], async () => {
    await fetchProducts()
})

function clearFilter() {
    searchQuery.value = ''
    selectedCategory.value = ''
}

function findProduct(id) {
    return products.value.find(d => d.id == id)
}

function selectItem(id) {
    let checkItem = selectedItems.value.find(d => d.productId == id)
    if (checkItem) {
        addItem(id)
        return
    }

    const product = findProduct(id)
    if (!product || product.current_stock < 1) {
        addToast('Stok produk habis!', 'danger')
        return
    }

    product.current_stock -= 1

    const item = {
        productId: id,
        quantity: 1,
        price: product.price,
        subtotal: product.price,
        productUnit: product.unit || 'pcs'
    }

    selectedItems.value.push(item)
    if (errors.value.saleDetails) delete errors.value.saleDetails
    calculateSubTotal()
}

function addItem(id) {
    let item = selectedItems.value.find(d => d.productId == id)
    const product = findProduct(id)

    if (product && product.current_stock >= 1) {
        item.quantity += 1
        item.subtotal += product.price
        product.current_stock -= 1
        calculateSubTotal()
        addToast('Item berhasil ditambahkan!', 'success')
    } else {
        addToast('Item gagal ditambahkan. Stok habis!', 'danger')
    }
}

function decreaseItem(id) {
    const product = findProduct(id)
    let item = selectedItems.value.find(d => d.productId == id)

    if (!item || !product) return

    if (item.quantity == 1) {
        removeItem(id)
    } else if (item.quantity > 1 && product.current_stock < product.stock) {
        item.quantity -= 1
        item.subtotal -= product.price
    }
    product.current_stock += 1

    calculateSubTotal()
}

function removeItem(id) {
    selectedItems.value = selectedItems.value.filter(d => d.productId !== id)
}

function calculateSubTotal() {
    subTotal.value = selectedItems.value.reduce((acc, curr) => acc + curr.subtotal, 0)
    calculateTotal()
}

function calculateDiscount() {
    let discVal = Number(discount.value) || 0

    if (discVal < 0) {
        discVal = 0
    }

    if (discVal > subTotal.value) {
        discVal = subTotal.value
    }

    discount.value = discVal
    calculateTotal()
}

function calculateTotal() {
    const discVal = Number(discount.value) || 0
    const calculatedTotal = subTotal.value - discVal
    total.value = calculatedTotal < 0 ? 0 : calculatedTotal
}

watch(discount, () => {
    calculateDiscount()
})
</script>

<template>
    <div>
        <section class="page-body">
            <section class="data">
                <BackLink label="Lihat semua transaksi" routeName="sales-view" variant="primary" />

                <section class="filters">
                    <SearchInput v-model="searchQuery" placeholder="Cari data berdasarkan nama atau kode produk" />
                    <SelectInput v-model="selectedCategory" placeholder="Pilih Kategori" :options="categoryOptions" />
                    <Button variant="primary" @click="clearFilter()">Bersihkan Filter</Button>
                    <Button variant="primary-solid" class="btn-summary" @click="toggleSummary()">
                        <i class="bi bi-wallet-fill"></i> Lihat Ringkasan Belanja ({{ selectedItems.length }})
                    </Button>
                </section>
                <section class="products">
                    <ProductCard v-for="(item, index) in products" :key="index" :products="item"
                        @click="selectItem(item.id)" />
                </section>
            </section>

            <div v-if="isSummaryOpen" class="summary-overlay" @click="closeSummary()"></div>

            <aside class="summary" :class="{ 'is-open': isSummaryOpen }">
                <div class="summary-header-mobile">
                    <span>Ringkasan Belanja</span>
                    <button class="close-btn" @click="closeSummary()"><i class="bi bi-x"></i></button>
                </div>

                <div class="identity">
                    <h3 class="summary-title">Edit Data Transaksi</h3>
                    <h2 class="transaction-code">#{{ transactionCode }}</h2>
                    <p v-if="errors.code" class="error-text">{{ errors.code[0] }}</p>
                </div>

                <div class="divider">
                    <span class="divider-label">{{ selectedItems.length }} Items Selected</span>
                    <div class="dashed-line"></div>
                </div>

                <p v-if="errors.saleDetails" class="error-text">{{ errors.saleDetails[0] }}</p>

                <div class="items">
                    <div class="item" v-for="(item, index) in selectedItems" :key="index">
                        <div class="item-image">
                            <img :src="findProduct(item.productId)?.images || '/placeholder.png'" alt="Image">
                        </div>
                        <div class="item-body">
                            <h4 class="item-title">{{ findProduct(item.productId)?.name }}</h4>
                            <p class="item-category">{{ findProduct(item.productId)?.category }}</p>
                            <p class="item-price">Rp {{ item.subtotal?.toLocaleString('id-ID') }}</p>
                            <div class="item-action">
                                <Button variant="primary" @click="decreaseItem(item.productId)">-</Button>
                                <div class="item-quantity">{{ item.quantity }}</div>
                                <Button variant="primary" :disabled="findProduct(item.productId)?.current_stock == 0"
                                    @click="addItem(item.productId)">+</Button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="divider">
                    <span class="divider-label">Customers Data</span>
                    <div class="dashed-line"></div>
                </div>

                <div class="customers">
                    <div class="customer-item">
                        <span class="customer-item-label">Nama Customer</span>
                        <InputText v-model="customerName" placeholder="Komang" type="text"
                            :error="errors.customerName" />
                    </div>
                    <div class="customer-item">
                        <span class="customer-item-label">Nomor Telepon</span>
                        <InputText v-model="customerPhone" placeholder="08......" type="text"
                            :error="errors.customerPhone" />
                    </div>
                </div>

                <div class="divider">
                    <span class="divider-label">Payment Details</span>
                    <div class="dashed-line"></div>
                </div>

                <div class="payments">
                    <div class="payment-item">
                        <span class="payment-item-label">Sub Totals</span>
                        <span class="payment-item-value">Rp {{ subTotal?.toLocaleString('id-ID') }}</span>
                    </div>
                    <div class="payment-item">
                        <span class="payment-item-label">Discount</span>
                        <span class="payment-item-value">
                            <InputText v-model="discount" placeholder="10000" type="number" :isDisabled="subTotal == 0"
                                :error="errors.discount" />
                        </span>
                    </div>

                    <div class="payment-item total-row">
                        <span class="payment-item-label">Total</span>
                        <span class="payment-item-value">Rp {{ total?.toLocaleString('id-ID') }}</span>
                    </div>
                    <p v-if="errors.totalPrice" class="error-text">{{ errors.totalPrice[0] }}</p>
                </div>

                <div class="select-wrapper">
                    <SelectInput v-model="selectedPaymentMethod" placeholder="Pilih metode pembayaran"
                        :options="paymentMethodOptions" :error="errors.paymentMethod" />
                </div>

                <div v-if="selectedPaymentMethod === 'transfer' || selectedPaymentMethod === 'qris'"
                    class="proof-upload-wrapper">
                    <label class="proof-label">Bukti Pembayaran ({{ selectedPaymentMethod.toUpperCase() }})</label>

                    <div v-if="!paymentProofPreview" class="file-dropzone"
                        :class="{ 'has-error': errors.paymentProof }">
                        <input type="file" accept="image/png, image/jpeg, image/webp" :disabled="isUploadingProof"
                            @change="handleFileChange" />
                        <span v-if="isUploadingProof"><i class="bi bi-arrow-repeat"></i> Mengunggah...</span>
                        <span v-else><i class="bi bi-cloud-arrow-up"></i> Pilih Gambar (Max 2MB)</span>
                    </div>

                    <div v-else class="proof-preview">
                        <img :src="paymentProofPreview" alt="Preview Bukti Pembayaran" />
                        <button type="button" class="btn-remove-proof" @click="removePaymentProof">
                            <i class="bi bi-trash"></i> Hapus
                        </button>
                    </div>
                    <p v-if="errors.paymentProof" class="error-text">{{ errors.paymentProof[0] }}</p>
                </div>

                <p v-if="errors.status" class="error-text">{{ errors.status[0] }}</p>

                <div class="action-grid">
                    <Button variant="primary-solid" :disabled="isUploadingProof" @click="submit('paid')">Update & Place
                        Order</Button>
                    <Button variant="border-primary" :disabled="isUploadingProof" title="Simpan sebagai Draft"
                        @click="submit('draft')">
                        <i class="bi bi-journal"></i>
                    </Button>
                </div>

                <Button variant="border-danger" @click="closeSummary()">Cancel</Button>
            </aside>
        </section>
    </div>
</template>

<style scoped>
.page-body {
    display: grid;
    grid-template-columns: 3fr 1fr;
    gap: 30px;
}

.filters {
    margin: 30px 0;
}

.products {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
}

.btn-summary {
    display: none;
}

.summary-header-mobile {
    display: none;
}

.summary-overlay {
    display: none;
}

.summary {
    border-left: 1px solid #E5E5E5;
    padding: 15px 20px;
    background-color: #FFFFFF;
    font-family: 'Poppins', sans-serif;
    display: flex;
    flex-direction: column;
    height: 95vh;
    position: sticky;
    top: 24px;
    overflow-y: auto;
}

.identity {
    text-align: center;
    margin-bottom: 20px;
}

.summary-title {
    font-size: 20px;
    font-weight: 600;
    color: #2D2D2D;
    margin: 0 0 4px 0;
}

.transaction-code {
    font-size: 30px;
    font-weight: 800;
    color: var(--primary);
    margin: 0;
}

.divider {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 16px 0;
}

.divider-label {
    color: #444;
    font-family: Poppins;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}

.dashed-line {
    flex-grow: 1;
    border-bottom: 1px dashed #444;
}

.items {
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow-y: auto;
    min-height: 150px;
    max-height: 40vh;
}

.item {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    padding-bottom: 12px;
    border-bottom: 1px solid #F0F0F0;
}

.item:last-child {
    border-bottom: none;
}

.item-image {
    width: 100px;
    height: 100px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

.item-image img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
}

.item-body {
    flex-grow: 1;
}

.item-title {
    font-size: 20px;
    font-weight: 700;
    color: #1A1A1A;
    margin: 0 0 2px 0;
}

.item-category {
    font-size: 14px;
    color: #8C8C8C;
    margin: 0 0 4px 0;
}

.item-price {
    font-size: 18px;
    font-weight: 700;
    color: #FF5700;
    margin: 0 0 10px 0;
}

.item-action {
    display: flex;
    align-items: center;
    gap: 10px;
}

.item-quantity {
    border: 1px solid #E0E0E0;
    padding: 8px 20px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 500;
    color: #333333;
}

.customers {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
}

.customer-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: #555555;
    margin-bottom: 10px;
}

.payments {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
}

.payment-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: #555555;
}

.payment-item-value {
    font-weight: 700;
    color: #1A1A1A;
}

.select-wrapper {
    margin-bottom: 12px;
}

.error-text {
    color: #dc2626;
    font-size: 12px;
    margin: 4px 0 8px 0;
}

.proof-upload-wrapper {
    margin-bottom: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.proof-label {
    font-size: 12px;
    font-weight: 600;
    color: #444;
}

.file-dropzone {
    position: relative;
    border: 1.5px dashed #ccc;
    border-radius: 8px;
    padding: 12px;
    text-align: center;
    font-size: 12px;
    color: #666;
    cursor: pointer;
    background-color: #fafafa;
    transition: border-color 0.2s;
}

.file-dropzone.has-error {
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

.proof-preview {
    position: relative;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    overflow: hidden;
    background: #f9f9f9;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px;
    gap: 8px;
}

.proof-preview img {
    max-width: 100%;
    max-height: 120px;
    object-fit: contain;
    border-radius: 4px;
}

.btn-remove-proof {
    background: #fee2e2;
    color: #dc2626;
    border: none;
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
}

.action-grid {
    display: flex;
    gap: 10px;
    margin-bottom: 12px;
}

.action-grid button:nth-child(1) {
    width: 100%;
}

@media screen and (max-width: 991.98px) {
    .page-body {
        grid-template-columns: 1fr;
        padding-bottom: 30px;
    }

    .filters .field,
    .filters button {
        width: 100%;
    }

    .btn-summary {
        display: block;
        width: 100%;
    }

    .summary-overlay {
        display: block;
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.5);
        z-index: 999;
    }

    .summary-header-mobile {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: 700;
        font-size: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #eee;
        margin-bottom: 12px;
    }

    .close-btn {
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        line-height: 1;
        color: #666;
    }

    .summary {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -45%) scale(0.95);
        width: 90%;
        max-width: 440px;
        max-height: 88vh;
        background-color: #FFFFFF;
        z-index: 1000;
        border-radius: 16px;
        border-left: none;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        padding: 16px;
        opacity: 0;
        visibility: hidden;
        transition: all 0.2s ease-in-out;
        overflow-y: auto;
    }

    .summary.is-open {
        opacity: 1;
        visibility: visible;
        transform: translate(-50%, -50%) scale(1);
    }

    .summary-title {
        font-size: 15px;
    }

    .transaction-code {
        font-size: 22px;
    }

    .divider {
        margin: 10px 0;
    }

    .items {
        max-height: 140px;
    }

    .item-title {
        font-size: 15px;
    }

    .item-price {
        font-size: 14px;
    }

    .item-image {
        width: 60px;
        height: 60px;
    }
}
</style>