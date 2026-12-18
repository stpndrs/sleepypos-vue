<script setup>
import { ref, computed, watch } from 'vue';
import SearchInput from '@/components/SearchInput.vue';
import ObjectTable from '@/components/Table.vue';
import Pagination from '@/components/Pagination.vue';
import Link from '@/components/Link.vue';
import Button from '@/components/Button.vue';
import router from '@/router';
import { users } from '@/data/users';

const searchQuery = ref('');
const currentPage = ref(1);
const perPage = ref(10);

const filteredUsers = computed(() => {
    const query = searchQuery.value.toLowerCase();
    return users.filter((user) =>
        [user.name, user.username, user.email].some((value) => value.toLowerCase().includes(query)),
    );
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredUsers.value.length / perPage.value)));

const usersData = computed(() => {
    const start = (currentPage.value - 1) * perPage.value;
    return filteredUsers.value.slice(start, start + perPage.value).map((user, index) => ({
        no: start + index + 1,
        ...user,
    }));
});

watch(searchQuery, () => {
    currentPage.value = 1;
});

function confirmDelete() {
    confirm('Apakah Anda yakin ingin menghapus pengguna ini?');
}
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
                                variant="border-danger"
                                aria-label="Hapus pengguna"
                                @click="confirmDelete"
                            >
                                <i class="bi bi-trash"></i>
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
