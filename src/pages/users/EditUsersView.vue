<script setup>
import { reactive, watch } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

const route = useRoute();
const { addToast } = useToast();

const form = reactive({
    name: '',
    username: '',
    email: null,
    phone: null,
    password: null,
    role: '',
});

const roleOptions = ['owner', 'kasir'];

async function loadUser() {
    if (!route.params.id) return;

    try {
        const response = await axios.get(`${import.meta.env.VITE_APP_API_URL}/users/${route.params.id}`);
        const user = response.data.data.items || response.data.data;

        form.name = user.name;
        form.username = user.username;
        form.email = user.email;
        form.phone = user.phone || null;
        form.password = null;
        form.role = user.role;
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal mengambil data pengguna', 'danger');
        console.error('Gagal mengambil data pengguna:', error);
    }
}

async function submitForm() {
    const payload = {
        name: form.name,
        username: form.username,
        email: form.email,
        phone: form.phone,
        role: form.role,
    };

    if (form.password) {
        payload.password = form.password;
    }

    try {
        const response = await axios.put(
            `${import.meta.env.VITE_APP_API_URL}/users/${route.params.id}`,
            payload,
        );
        addToast(response.data.message || 'Pengguna berhasil diperbarui', 'success');
        router.push({ name: 'users-view' });
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal memperbarui pengguna', 'danger');
    }
}

function cancel() {
    router.push({ name: 'users-view' });
}

watch(() => route.params.id, loadUser, { immediate: true });
</script>

<template>
    <div class="page">
        <section class="button-back">
            <BackLink label="Lihat semua pengguna" routeName="users-view" variant="primary" />
        </section>

        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Edit Pengguna</h1>
                <p class="page-description">Perbarui informasi akun pengguna</p>
            </div>
        </section>

        <section class="data">
            <form class="form" @submit.prevent="submitForm">
                <div class="form-top">
                    <div class="column-left">
                        <InputText
                            v-model="form.name"
                            label="Nama Pengguna"
                            placeholder="Nama pengguna"
                            required
                        />

                        <InputText
                            v-model="form.email"
                            label="Email"
                            type="email"
                            placeholder="Email pengguna"
                            required
                        />
                        <InputText
                            v-model="form.phone"
                            label="Nomor Telepon"
                            type="tel"
                            placeholder="Nomor telepon pengguna"
                            required
                        />
                    </div>

                    <div class="column-right">
                        <InputText
                            v-model="form.username"
                            label="Username"
                            placeholder="Username pengguna"
                            required
                        />

                        <InputText
                            v-model="form.password"
                            label="Password"
                            placeholder="Kosongkan jika tidak diubah"
                            type="password"
                        />

                        <SelectInput
                            v-model="form.role"
                            label="Peran Pengguna"
                            placeholder="Pilih peran pengguna"
                            :options="roleOptions"
                        />
                    </div>
                </div>

                <div class="btn-group">
                    <Button type="submit" variant="primary-solid">Simpan Perubahan</Button>
                    <Button type="button" variant="border-primary" @click="cancel">Batalkan</Button>
                </div>
            </form>
        </section>
    </div>
</template>

<style scoped>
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

@media (max-width: 991.98px) {
    .form-top {
        grid-template-columns: 1fr;
    }
}
</style>
