<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Table from '@/components/Table.vue';
import { useToast } from '@/composables/useToast.js';

const route = useRoute();
const { addToast } = useToast();

const isLoading = ref(false);
const isImageModalOpen = ref(false);

// State Transaksi
const transaction = ref({
    id: null,
    code: '-',
    status: '-',
    cashierName: '-',
    customerName: '-',
    customerPhone: '-',
    notes: '-',
    date: '-',
    items: [],
    paymentMethod: '-',
    proofPayment: null,
    subTotal: 0,
    discount: 0,
    totalPrice: 0,
    payedTotal: 0
});

const proofPaymentUrl = computed(() => {
    if (!transaction.value.proofPayment) return null;
    if (transaction.value.proofPayment.startsWith('http')) {
        return transaction.value.proofPayment;
    }
    const baseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${transaction.value.proofPayment}`;
});

const totalItems = computed(() => {
    return transaction.value.items.reduce((acc, item) => acc + item.qty, 0);
});

const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(price || 0);
};

const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
};

const headItems = ["Nama Item", "Qty Item", "Satuan", "Harga Satuan", "Sub Total"];

async function fetchTransactionDetail() {
    const saleId = route.params.id;
    if (!saleId) return;

    isLoading.value = true;
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/sales/${saleId}`);
        const data = response.data.data.items;

        const details = data.saleDetails || [];
        const calculatedSubTotal = details.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0);

        transaction.value = {
            id: data.id,
            code: data.code,
            status: data.status,
            cashierName: data.cashier?.name || '-',
            customerName: data.customerName || '-',
            customerPhone: data.customerPhone || '-',
            notes: data.notes || '-',
            date: formatDate(data.createdAt),
            items: details.map(detail => ({
                name: detail.product?.name || detail.productId,
                qty: detail.quantity,
                unit: detail.productUnit,
                unitPrice: formatPrice(detail.unitPrice),
                subTotal: formatPrice(detail.subtotal)
            })),
            paymentMethod: data.paymentMethod?.toUpperCase() || '-',
            proofPayment: data.proofPayment || null,
            subTotal: calculatedSubTotal || data.totalPrice,
            discount: data.discount || 0,
            totalPrice: data.totalPrice,
            payedTotal: data.totalPrice
        };
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal memuat detail transaksi', 'danger');
        console.error(error);
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    fetchTransactionDetail();
});
</script>

<template>
    <div class="page-container">
        <header class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Detail Riwayat Transaksi</h1>
                <p class="page-description">Riwayat transaksi penjualan pada sleepy-pos</p>
            </div>
        </header>

        <section class="page-body">
            <BackLink routeName="sales-view" variant="primary" label="Lihat semua transaksi" />

            <section class="transaction-identity">
                <span class="date"><i class="bi bi-calendar-check"></i> {{ transaction.date }}</span>
                <span class="code"><i class="bi bi-receipt"></i> {{ transaction.code }}</span>
                <span class="status" :class="transaction.status?.toLowerCase()">
                    <i class="bi bi-check-circle"></i> {{ transaction.status }}
                </span>
            </section>

            <section class="transaction-details">
                <div class="items">
                    <p class="section-label">Transaction Details</p>
                    <div class="table-responsive">
                        <Table :head="headItems" :items="transaction.items" />
                    </div>
                </div>

                <div class="buyers">
                    <p class="section-label">Buyer & Cashier Detail</p>
                    <div class="buyer-info">
                        <div class="buyer-row">
                            <span>Kasir</span>
                            <span class="buyer-val">{{ transaction.cashierName }}</span>
                        </div>
                        <div class="buyer-row">
                            <span>Customer Name</span>
                            <span class="buyer-val">{{ transaction.customerName }}</span>
                        </div>
                        <div class="buyer-row">
                            <span>Phone Number</span>
                            <span class="buyer-val">{{ transaction.customerPhone }}</span>
                        </div>
                        <div class="buyer-row">
                            <span>Catatan</span>
                            <span class="buyer-val">{{ transaction.notes }}</span>
                        </div>
                    </div>
                </div>
            </section>

            <section class="payment-details">
                <div class="payment-grid">
                    <!-- Kolom Kiri: Ringkasan Angka -->
                    <div>
                        <p class="section-label">Payment Detail</p>
                        <div class="payment-summary">
                            <div class="payment-row">
                                <p>Jumlah Item</p>
                                <p><span>{{ totalItems }}</span> Item</p>
                            </div>
                            <div class="payment-row">
                                <p>Metode Pembayaran</p>
                                <p>{{ transaction.paymentMethod }}</p>
                            </div>
                            <div class="payment-row">
                                <p>Subtotal</p>
                                <p>{{ formatPrice(transaction.subTotal) }}</p>
                            </div>
                            <div class="payment-row">
                                <p>Diskon</p>
                                <p>{{ formatPrice(transaction.discount) }}</p>
                            </div>
                            <div class="payment-row total-highlight">
                                <p>Dibayarkan</p>
                                <p>{{ formatPrice(transaction.payedTotal) }}</p>
                            </div>
                        </div>
                    </div>

                    <div class="payment-proof-section">
                        <p class="section-label">Bukti Pembayaran</p>

                        <div v-if="proofPaymentUrl" class="proof-card" @click="isImageModalOpen = true">
                            <img :src="proofPaymentUrl" alt="Bukti Pembayaran" />
                            <div class="proof-overlay">
                                <span><i class="bi bi-zoom-in"></i> Klik untuk memperbesar</span>
                            </div>
                        </div>

                        <div v-else class="proof-empty">
                            <i class="bi bi-image"></i>
                            <span>Tidak ada bukti pembayaran terlampir</span>
                        </div>
                    </div>
                </div>
            </section>
        </section>

        <div v-if="isImageModalOpen && proofPaymentUrl" class="image-modal-overlay" @click="isImageModalOpen = false">
            <div class="image-modal-content" @click.stop>
                <button class="modal-close-btn" @click="isImageModalOpen = false">
                    <i class="bi bi-x-lg"></i>
                </button>
                <img :src="proofPaymentUrl" alt="Bukti Pembayaran Full" />
            </div>
        </div>
    </div>
</template>

<style scoped>
.page-container {
    width: 100%;
    padding: 16px;
    box-sizing: border-box;
}

.page-header {
    margin-bottom: 20px;
}

.page-title {
    font-size: 24px;
    font-weight: 700;
    margin: 0 0 4px 0;
    color: #1a1a1a;
}

.page-description {
    font-size: 14px;
    color: #666;
    margin: 0;
}

.transaction-identity {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    margin: 16px 0;
}

.transaction-identity span {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: 'Poppins', sans-serif;
    font-weight: 500;
}

.transaction-identity .date,
.transaction-identity .code {
    padding-right: 12px;
    border-right: 1px solid #d0d0d0;
}

.transaction-identity .status {
    padding: 4px 12px;
    border-radius: 100px;
    background: #1b6420;
    font-size: 12px;
    font-weight: 600;
    color: #ffffff;
    text-transform: capitalize;
}

.transaction-identity .status.draft,
.transaction-identity .status.po {
    background: #d97706;
}

.transaction-identity .status.cancel {
    background: #dc2626;
}

.section-label {
    font-size: 13px;
    color: #787878;
    font-family: 'Poppins', sans-serif;
    font-weight: 600;
    margin: 0 0 12px 0;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.transaction-details {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 24px;
    border-top: 1px solid #e5e5e5;
    padding-top: 16px;
}

.items {
    border-right: 1px solid #e5e5e5;
    padding-right: 24px;
}

.table-responsive {
    width: 100%;
    overflow-x: auto;
}

.buyers .buyer-info {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.buyer-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
    font-family: 'Poppins', sans-serif;
}

.buyer-row span:first-child {
    color: #666;
}

.buyer-val {
    font-weight: 600;
    color: #1a1a1a;
}

.payment-details {
    border-top: 1px solid #e5e5e5;
    padding-top: 16px;
    margin-top: 20px;
}

.payment-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    align-items: start;
}

.payment-summary {
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: 400px;
}

.payment-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-family: 'Poppins', sans-serif;
    font-size: 14px;
}

.payment-row p {
    margin: 0;
}

.payment-row p:first-child {
    color: #555;
}

.payment-row p:last-child {
    font-weight: 600;
    color: #1a1a1a;
}

.total-highlight p:last-child {
    font-size: 16px;
    color: #ff5700;
    font-weight: 700;
}

.proof-card {
    position: relative;
    width: 100%;
    max-width: 280px;
    height: 180px;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    overflow: hidden;
    cursor: pointer;
    background-color: #f9f9f9;
    display: flex;
    align-items: center;
    justify-content: center;
}

.proof-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.2s ease;
}

.proof-card:hover img {
    transform: scale(1.03);
}

.proof-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 500;
    opacity: 0;
    transition: opacity 0.2s ease;
}

.proof-card:hover .proof-overlay {
    opacity: 1;
}

.proof-empty {
    width: 100%;
    max-width: 280px;
    height: 120px;
    border: 1.5px dashed #d5d5d5;
    border-radius: 10px;
    background-color: #fafafa;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #888;
    font-size: 13px;
}

.proof-empty i {
    font-size: 24px;
}

.image-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.8);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
}

.image-modal-content {
    position: relative;
    max-width: 90vw;
    max-height: 90vh;
}

.image-modal-content img {
    max-width: 100%;
    max-height: 85vh;
    border-radius: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    object-fit: contain;
}

.modal-close-btn {
    position: absolute;
    top: -16px;
    right: -16px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: none;
    background: #ffffff;
    color: #1a1a1a;
    font-size: 16px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

@media (max-width: 991.98px) {
    .transaction-details {
        grid-template-columns: 1.5fr 1fr;
        gap: 16px;
    }

    .items {
        padding-right: 16px;
    }
}

@media (max-width: 767.98px) {
    .page-title {
        font-size: 20px;
    }

    .transaction-details,
    .payment-grid {
        grid-template-columns: 1fr;
        gap: 20px;
    }

    .items {
        border-right: none;
        padding-right: 0;
        border-bottom: 1px solid #e5e5e5;
        padding-bottom: 16px;
    }

    .payment-summary,
    .proof-card,
    .proof-empty {
        max-width: 100%;
    }
}

@media (max-width: 480px) {
    .transaction-identity {
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    .transaction-identity .date,
    .transaction-identity .code {
        border-right: none;
        padding-right: 0;
    }
}
</style>