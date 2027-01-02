<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import axios from 'axios';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import Button from '@/components/Button.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

const { addToast } = useToast();

const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);
const loading = ref(false);

const usersData = ref([]);
const totalItems = ref(0);
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)));

function roleLabel(role) {
    if (role === 'owner') return 'Owner';
    if (role === 'kasir') return 'Kasir';
    return role || '-';
}

async function fetchData() {
    const params = {
        page: currentPage.value,
        limit: perPage.value,
    };

    if (searchQuery.value.trim() !== '') {
        params.search = searchQuery.value.trim();
    }

    loading.value = true;
    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/users`, { params });
        const result = response.data.data;
        const start = (currentPage.value - 1) * perPage.value;

        usersData.value = (result.items || []).map((item, index) => ({
            no: start + index + 1,
            id: item.id,
            nama: item.name,
            username: item.username,
            email: item.email,
            phone: item.phone || '-',
            role: roleLabel(item.role),
            isActive: item.isActive,
        }));
        totalItems.value = result.meta?.total ?? 0;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data pengguna', 'danger');
        console.error('Gagal mengambil data pengguna:', error);
    } finally {
        loading.value = false;
    }
}

let searchTimer;
watch(searchQuery, () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        if (currentPage.value !== 1) currentPage.value = 1;
        else fetchData();
    }, 1000);
});
watch([currentPage, perPage], fetchData, { immediate: true });

const showStatusConfirm = ref(false);
const selectedUser = ref(null);
const isTogglingStatus = ref(false);

function openStatusConfirm(row) {
    selectedUser.value = row;
    showStatusConfirm.value = true;
}

async function confirmToggleStatus() {
    if (!selectedUser.value) return;

    isTogglingStatus.value = true;
    try {
        const response = await axios.patch(
            `${import.meta.env.VITE_APP_API_URL}/users/${selectedUser.value.id}`,
            { isActive: !selectedUser.value.isActive },
        );
        await fetchData();
        addToast(response.data.message || 'Status pengguna berhasil diperbarui', 'success');
        showStatusConfirm.value = false;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal memperbarui status pengguna', 'danger');
    } finally {
        isTogglingStatus.value = false;
    }
}

onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<template>
    <div class="page">
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Daftar Pengguna</h1>
                <p class="page-description">Daftar akun pengguna sleepy-pos</p>
            </div>
            <div class="page-action">
                <Link routeName="create-users-view" variant="primary">Tambah Pengguna</Link>
            </div>
        </section>
        <section class="page-body">
            <section class="filters">
                <SearchInput
                    v-model="searchQuery"
                    placeholder="Cari berdasarkan nama, username, atau email pengguna"
                />
            </section>
            <section class="data">
                <ObjectTable
                    :head="['NO', 'NAMA', 'USERNAME', 'EMAIL', 'PHONE NUMBER', 'ROLE', 'AKSI']"
                    :items="usersData"
                    :hide="['id']"
                    :loading="loading"
                >
                    <template #aksi="{ row }">
                        <div class="action-buttons">
                            <Button
                                variant="primary-solid"
                                aria-label="Edit pengguna"
                                @click="
                                    router.push({ name: 'edit-users-view', params: { id: row.id } })
                                "
                            >
                                <i class="bi bi-pencil"></i>
                            </Button>
                            <Button
                                :variant="row.isActive ? 'border-danger' : 'border-primary'"
                                class="toggle-status"
                                :aria-label="row.isActive ? 'Nonaktifkan pengguna' : 'Aktifkan pengguna'"
                                :title="row.isActive ? 'Nonaktifkan pengguna' : 'Aktifkan pengguna'"
                                @click="openStatusConfirm(row)"
                            >
                                <i class="bi bi-power"></i>
                            </Button>
                        </div>
                    </template>
                </ObjectTable>
            </section>
        </section>
        <section class="page-footer">
            <div class="pagination-footer">
                <Pagination
                    v-model:currentPage="currentPage"
                    v-model:perPage="perPage"
                    :totalPages="totalPages"
                />
            </div>
        </section>

        <ConfirmModal
            v-model="showStatusConfirm"
            :title="selectedUser?.isActive ? 'Nonaktifkan Pengguna?' : 'Aktifkan Pengguna?'"
            :message="`Apakah Anda yakin ingin ${selectedUser?.isActive ? 'menonaktifkan' : 'mengaktifkan'} pengguna ${selectedUser?.nama || ''}?`"
            :confirm-text="selectedUser?.isActive ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'"
            cancel-text="Batal"
            :confirm-variant="selectedUser?.isActive ? 'danger' : 'primary-solid'"
            :loading="isTogglingStatus"
            @confirm="confirmToggleStatus"
        />
    </div>
</template>

<style scoped>
.page {
    display: flex;
    flex-direction: column;
    min-height: 100%;
}

.filters {
    width: 35%;
}

.data {
    margin-top: 20px;
    contain: inline-size;
    overflow-x: auto;
}

.pagination-footer {
    margin-top: auto;
    display: flex;
    justify-content: flex-end;
}

.action-buttons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
}

.action-buttons .toggle-status {
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 10px;
}

@media (max-width: 991.98px) {
    .page-body .filters {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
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

    .filters {
        width: 100%;
    }
}
</style>
