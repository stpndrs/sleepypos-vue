<script setup>
import Button from '@/components/Button.vue'
import InputText from '@/components/InputText.vue'
import SelectInput from '@/components/SelectInput.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const { addToast } = useToast()
const router = useRouter()
const route = useRoute()
const categories = ref(['makanan', 'minuman', 'paket'])
const units = ref(['pcs', 'pack'])

const errors = ref([])

const category = ref()
const unit = ref()
const name = ref()
const price = ref()
const images = ref()
const notes = ref()

const submit = async () => {
    await axios.post(`${import.meta.env.VITE_APP_API_URL}/products`, {
        name: name.value,
        price: price.value,
        unit: unit.value,
        category: category.value,
    })
        .then((a) => {
            addToast(a.data.message, 'success')
            router.push({ name: 'products-view' })
        })
        .catch(e => {
            if (e.status === 400) {
                errors.value = e.response.data.errors
            }
            addToast(e.response.data.message, 'danger')
            console.error(e.response)
        })
}

</script>

<template>
    <div>
        <section class="page-header">
            <div class="page-identity">
                <h1 class="page-title">Tambah Produk</h1>
                <p class="page-description">Tambah produk penjualan</p>
            </div>
        </section>
        <section class="page-body">
            <form action="#" method="post" @submit.prevent="submit">
                <section class="form-body">
                    <div class="col">
                        <SelectInput label="Kategori Produk" v-model="category" :error="errors.category"
                            :required="true" placeholder="Pilih Kategori" :options="categories" />
                        <SelectInput label="Satuan Produk" v-model="unit" :required="true" :error="errors.unit"
                            placeholder="Pilih Satuan" :options="units" />
                        <InputText label="Nama Produk" :required="true" :error="errors.name" v-model="name"
                            placeholder="Nama produk" type="text" />
                    </div>
                    <div class="col">
                        <InputText label="Harga Produk" :required="true" :error="errors.price"
                            placeholder="Harga produk" type="number" v-model="price" />
                        <InputText label="Upload gambar Produk" :required="false" :error="errors.images"
                            placeholder="Upload gambar produk" type="file" v-model="images" />
                        <InputText label="Catatan Produk" :required="false" :error="errors.notes"
                            placeholder="Catatan produk" type="textarea" v-model="notes" />
                    </div>
                </section>
                <section class="form-footer">
                    <div class="btn-group">
                        <Button type="submit" variant="primary-solid">Simpan</Button>
                        <Button type="button" variant="border-primary"
                            @click="router.push({ name: 'products-view' })">Batalkan</Button>
                    </div>
                </section>
            </form>
        </section>
    </div>
</template>

<style scoped>
.form-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
}

@media (max-width: 991.98px) {
    .form-body {
        grid-template-columns: 1fr;
    }
}
</style>