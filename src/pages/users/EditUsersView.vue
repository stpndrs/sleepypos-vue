<script setup>
import { reactive, watch } from 'vue';
import { useRoute } from 'vue-router';
import BackLink from '@/components/BackLink.vue';
import Button from '@/components/Button.vue';
import InputText from '@/components/InputText.vue';
import SelectInput from '@/components/SelectInput.vue';
import router from '@/router';
import { users } from '@/data/users';

const route = useRoute();

function getUser(id) {
    //Mungkin bisa di ganti melakukan get ke api berdasarkan id nya
    return users.find((row) => String(row.id) === String(id)) ?? null;
}

const form = reactive({
    name: '',
    username: '',
    email: null,
    phone: null,
    password: null,
    role: '',
});

const roleOptions = ['Admin', 'Kasir'];

function loadUser() {
    const user = getUser(route.params.id);
    if (!user) {
        alert('Data pengguna tidak ditemukan');
        return;
    }

    form.name = user.name;
    form.username = user.username;
    form.email = user.email;
    form.phone = user.phone;
    form.password = null;
    form.role = user.role;
}

function submitForm() {
    console.log(`PUT /users/${route.params.id}`, { ...form });
    router.push({ name: 'users-view' });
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
