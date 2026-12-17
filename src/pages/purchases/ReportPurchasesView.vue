<script setup>
import { computed, ref, watch } from 'vue';
import axios from 'axios';
import DateRangeInput from '@/components/DateRangeInput.vue';
import SearchInput from '@/components/SearchInput.vue';
import Button from '@/components/Button.vue';
import BackLink from '@/components/BackLink.vue';
import { useToast } from '@/composables/useToast.js';

const { addToast } = useToast();

// Filter states
const startDate = ref('');
const endDate = ref('');
const searchQuery = ref('');

const purchasesData = ref([]);

function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

async function fetchData() {
    const params = { limit: 100 };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/purchases`, { params });
        const items = response.data.data.items || [];

        // backend findAll belum menerima startDate/endDate, jadi filter di sini
        purchasesData.value = items
            .map((item) => ({
                kode: item.code,
                tanggal: item.date,
                nama: item.buyerName || '-',
                catatan: item.notes || '-',
                total: item.totalPayyed,
            }))
            .filter((row) => {
                if (startDate.value && new Date(row.tanggal) < new Date(startDate.value)) return false;
                if (endDate.value && new Date(row.tanggal) > new Date(`${endDate.value}T23:59:59`)) return false;
                return true;
            });
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data pembelian', 'danger');
        console.error('Gagal mengambil data pembelian:', error);
    }
}

const selected = ref([]);

const allSelected = computed({
    get: () =>
        purchasesData.value.length > 0 && selected.value.length === purchasesData.value.length,
    set: (checked) => {
        selected.value = checked ? purchasesData.value.map((row) => row.kode) : [];
    },
});

function toggle(kode) {
    const index = selected.value.indexOf(kode);
    if (index === -1) {
        selected.value.push(kode);
    } else {
        selected.value.splice(index, 1);
    }
}

async function exportReport(format) {
    const params = { format };

    if (searchQuery.value.trim() !== '') params.search = searchQuery.value.trim();
    if (startDate.value) params.startDate = startDate.value;
    if (endDate.value) params.endDate = endDate.value;

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/purchases/export`, {
            params,
            responseType: 'blob',
        });

        const url = URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.download = `laporan_pembelian_${new Date().toISOString().slice(0, 10)}.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    } catch (error) {
        addToast('Gagal mengekspor laporan pembelian', 'danger');
        console.error('Gagal mengekspor laporan pembelian:', error);
    }
}

function exportExcel() {
    return exportReport('xlsx');
}

function exportPdf() {
    return exportReport('pdf');
}

watch([startDate, endDate, searchQuery], fetchData, { immediate: true });
</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Laporan Transaksi Pembelian</h1>
                <p class="page-description">Laporan pembelian transaksi</p>
            </div>
            <div class="page-action">
                <BackLink
                    routeName="purchases-view"
                    variant="primary"
                    label="Lihat semua transaksi"
                />
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <DateRangeInput
                    v-model:startDate="startDate"
                    v-model:endDate="endDate"
                    :label="''"
                />
                <SearchInput
                    v-model="searchQuery"
                    placeholder="Cari berdasarkan deskripsi atau nama pembeli"
                />
            </section>
            <section class="report-action">
                <Button variant="primary" @click="exportExcel"
                    ><i class="bi bi-file-earmark-excel"></i> Export Excel</Button
                >
                <Button variant="primary" @click="exportPdf"
                    ><i class="bi bi-file-earmark-pdf"></i> Export PDF</Button
                >
            </section>
            <section class="data">
                <table>
                    <thead>
                        <tr>
                            <th>
                                <input
                                    v-model="allSelected"
                                    type="checkbox"
                                    aria-label="Pilih semua pembelian"
                                />
                            </th>
                            <th>KODE TRANSAKSI</th>
                            <th>TANGGAL</th>
                            <th>NAMA PEMBELI</th>
                            <th>CATATAN</th>
                            <th>TOTAL HARGA</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in purchasesData" :key="row.kode">
                            <td>
                                <input
                                    :checked="selected.includes(row.kode)"
                                    type="checkbox"
                                    :aria-label="`Pilih pembelian ${row.kode}`"
                                    @change="toggle(row.kode)"
                                />
                            </td>
                            <td>{{ row.kode }}</td>
                            <td>{{ formatDate(row.tanggal) }}</td>
                            <td>{{ row.nama }}</td>
                            <td>{{ row.catatan }}</td>
                            <td>Rp{{ row.total.toLocaleString('id-ID') }}</td>
                        </tr>
                        <tr v-if="purchasesData.length === 0">
                            <td colspan="6" class="empty-row">Belum ada data</td>
                        </tr>
                    </tbody>
                </table>
            </section>
        </section>
    </div>
</template>

<style scoped>
.data {
    margin-top: 30px;
    border: 1px solid #e0e0e0;
    border-radius: 12px;
    padding: 8px 16px;
    overflow-x: auto;
    width: 100%;
}

.report-action {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    gap: 10px;
    margin-top: 10px;
}

.report-action button {
    width: 100%;
}

table,
th,
td {
    font-family: 'Poppins', sans-serif;
}

table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    /* table-layout: fixed; */
}

th {
    border-bottom: 1px solid #d0d0d0;
    padding: 10px;
    text-align: center;
    font-weight: normal;
}

td {
    padding: 10px;
    border-bottom: 1px solid #d9d9d9;
    text-align: center;
    word-wrap: break-word;
    white-space: normal;
    overflow-wrap: break-word;
    font-weight: 500;
}

.empty-row {
    color: #787878;
    padding: 24px 10px;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .data {
        grid-template-columns: 1fr;
    }

    .page-header {
        flex-direction: column;
        align-items: flex-start;
    }

    .page-action {
        width: 100%;
    }

    .page-action .btn {
        display: block;
        text-align: center;
        width: 100%;
        box-sizing: border-box;
    }
}
</style>
