<script setup>
import { reactive } from 'vue';
import axios from 'axios';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { useToast } from '@/composables/useToast.js';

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

async function Submit() {
    try {
        const response = await axios.post(`${import.meta.env.VITE_APP_API_URL}/users`, {
            ...form,
            isActive: true,
        });
        addToast(response.data.message || 'Pengguna berhasil disimpan', 'success');
        router.push({ name: 'users-view' });
    } catch (error) {
        addToast(error.response?.data?.message || 'Gagal menyimpan pengguna', 'danger');
    }
}

function Cancel() {
    router.push({ name: 'users-view' });
}
</script>

<template>
    <div class="page">
        <section class="button-back">
            <BackLink label="Lihat semua pengguna" routeName="users-view" variant="primary" />
        </section>

        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Tambah Pengguna</h1>
                <p class="page-description">Tambah akun pengguna baru</p>
            </div>
        </section>

        <section class="data">
            <form class="form" @submit.prevent="Submit">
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
                            placeholder="Password pengguna"
                            required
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
                    <Button type="submit" variant="primary-solid">Simpan</Button>
                    <Button type="button" variant="border-primary" @click="Cancel">Batalkan</Button>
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
