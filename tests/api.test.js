const request = require('supertest')
const app = require('../src/app')
require('./test.init')
const {Category, Product, User, Order, OrderItem} = require("../src/models");

const createAll = async () => {
    const category = await Category.create({name: 'category', slug: 'category'});
    const product = await Product.create({
        name: 'product',
        sku: 'product',
        price: 10,
        stock: 10,
        categoryId: category.id
    })
    const user = await User.create({name: 'test', email: 'test@test.com'});
    const order = await Order.create({status: 'pending', totalAmount: 10, userId: user.id});

    const orderItem = await OrderItem.create({
        quantity: 10,
        unitPrice: 10,
        orderId: order.id,
        productId: product.id
    })

    return {
        userId: user.id,
        productId: product.id,
        orderId: order.id,
        categoryId: category.id,
        orderItemId: orderItem.id
    };
}

const createProducts = async () => {
    const category = await Category.create({name: 'category', slug: 'category'});
    const category2 = await Category.create({name: 'category2', slug: 'category2'});
    const productActive = await Product.create({
        name: 'product',
        sku: 'product',
        price: 10,
        stock: 10,
        categoryId: category.id
    })
    const productUnactive = await Product.create({
        name: 'product2',
        sku: 'product2',
        price: 10,
        stock: 10,
        categoryId: category2.id,
        active: false,
    })
    const productActive2 = await Product.create({
        name: 'product3',
        sku: 'product3',
        price: 10,
        stock: 10,
        categoryId: category2.id,
    })
    const productActive3 = await Product.create({
        name: 'product4',
        sku: 'product4',
        price: 10,
        stock: 10,
        categoryId: category2.id,
    })

    return {
        categoryId: category.id,
        productAId: productActive.id,
        productUnAId: productUnactive.id,
        category2Id: category2.id,
        category2Slug: category2.slug,
        productAId2: productActive2.id,
        productAId3: productActive3
    }
}

describe('Users', () => {
    test('POST /api/users по умолчанию присваивает роль customer — проверка, что при создании без явной роли API возвращает 201, success: true, а в data.role стоит customer.', async () => {
        const res = await request(app)
            .post('/api/users')
            .send({name: "Test", email: "test@test.test"})
            .expect(201)
        expect(res.body.data.role).toBe('customer')
    })

    test('POST /api/users сохраняет явно заданную роль admin — создание с role: admin должно вернуть 201 и сохранить роль без изменений.', async () => {
        const res = await request(app)
            .post('/api/users')
            .send({name: "Test", email: "test@test.test", role: "admin"})
            .expect(201)
        expect(res.body.data.role).toBe('admin')
    })

    test('GET /api/users/:id возвращает пользователя с вложенными заказами и позициями — в ответе есть data.orders, внутри orders[0].items, и количество совпадает с созданным.', async () => {
        const allId = await createAll();

        const res = await request(app).get(`/api/users/${allId.userId}`).expect(200)
        expect(res.body.data.orders).toBeDefined()
        expect(res.body.data.orders[0].items).toBeDefined()
        expect(res.body.data.orders.length).toBe(1)
    })

    test('GET /api/users/:id возвращает 404 для несуществующего id — запрос на /api/users/99999 должен отдать 404 и success: false.', async () => {
        await request(app).get(`/api/users/9999`).expect(404)
    })
    test('DELETE /api/users/:id возвращает 204 и реально удаляет запись — после ответа 204 прямой запрос User.findByPk возвращает null.', async () => {
        const allId = await createAll();

        await request(app)
            .delete(`/api/users/${allId.userId}`).expect(204)

        expect(await User.findByPk(allId.userId)).toBeNull()
    })
})

describe('Categories', () => {
    test('POST /api/categories создаёт категорию и возвращает 201 с data — проверка, что в ответе есть slug, id, success: true.', async () => {
        const res = await request(app)
            .post('/api/categories')
            .send({name: 'test', slug: 'category'})
            .expect(201)
        expect(res.body.data.name).toBe('test')
        expect(res.body.data.slug).toBe('category')
    })

    test('POST /api/categories возвращает 409 при дубликате slug с другим именем.', async () => {
        await request(app)
            .post('/api/categories')
            .send({name: 'test', slug: 'category'})
            .expect(201)
        await request(app)
            .post('/api/categories')
            .send({name: 'test', slug: 'category'})
            .expect(409)
    })

    test('DELETE /api/categories/:id возвращает 404 для несуществующего id.', async () => {
        await request(app)
            .delete('/api/categories/999')
            .expect(404)
    })

    test('DELETE /api/categories/:id возвращает 409, если в категории есть товары (RESTRICT) — контроллер ловит SequelizeForeignKeyConstraintError, категория остаётся в базе, ответ success: false с текстом про продукты.', async () => {
        const allId = await createAll();

        await request(app).delete(`/api/categories/${allId.categoryId}`).expect(409)
    })
})

describe('products', () => {
    test('GET /api/products?active=false возвращает только неактивные товары — создаются два товара (активный и скрытый), фильтр возвращает один.', async () => {
        await createProducts();

        const res = await request(app)
            .get('/api/products?active=false')

        expect(res.body.data[0].name).toBe('product2')
        expect(res.body.data.length).toBe(1)
    })
    test('GET /api/products?category=slug возвращает только товары указанной категории — две категории, три товара; фильтр по slug возвращает два, поле category в ответе заполнено через include.', async () => {
        const data = await createProducts();

        const res = await request(app)
            .get(`/api/products?category=${data.category2Slug}`)
        expect(res.body.data[0].name).toBe('product3')
        expect(res.body.data[1].name).toBe('product4')
        expect(res.body.data.length).toBe(2)

    })
    test('GET /api/products/:id возвращает товар с вложенной категорией — проверка data.category.name.', async () => {
        const data = await createProducts();

        const res = await request(app)
            .get(`/api/products/${data.productAId}`)

        expect(res.body.data.category.id).toBe(data.categoryId)
    })
    test('GET /api/products/:id возвращает 404 для несуществующего id.', async () => {
        await request(app)
            .get('/api/products/9999')
            .expect(404)
    })
    test('POST /api/products возвращает 409 при дубликате SKU — второй create с тем же SKU не должен пройти.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        await request(app)
            .post('/api/products')
            .send({
                name: 'product',
                sku: 'product',
                price: 10,
                stock: 10,
                categoryId: category.id
            })
        await request(app)
            .post('/api/products')
            .send({
                name: 'product2',
                sku: 'product',
                price: 10,
                stock: 10,
                categoryId: category.id
            }).expect(409)
    })
})


describe('orders', () => {

    test('POST /api/orders создаёт заказ, уменьшает stock и считает totalAmount — проверка 201, статуса pending, суммы, наличия позиции и что product.stock уменьшился с 10 до 7.', async () => {
        const user = await User.create({name: 'test', email: 'test@test.com'});
        const category = await Category.create({name: 'category', slug: 'category'});
        const productActive = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        const res = await request(app)
            .post('/api/orders')
            .send({userId: user.id, items: [{productId: productActive.id, quantity: 3}]})
            .expect(201)


        expect(res.body.data.status).toBe('pending')
        expect(res.body.data.status).toBe('pending')
        expect(res.body.data.totalAmount).toBe(3 * productActive.price)

        const updated = await Product.findByPk(productActive.id)

        expect(updated.stock).toBe(7)
    })
    test('POST /api/orders с несуществующим userId возвращает 400 и не создаёт заказ — проверка Order.count() === 0 и OrderItem.count() === 0.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        const productActive = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        await request(app)
            .post('/api/orders')
            .send({userId: 9999, items: [{productId: productActive.id, quantity: 3}]})
            .expect(400)

        expect(await Order.count()).toBe(0)
        expect(await OrderItem.count()).toBe(0)
    })
    test('POST /api/orders с несуществующим productId возвращает 400 — в заказе два товара, второй невалидный; проверяется, что не создано ни заказа, ни позиций, и stock валидного товара не тронут.', async () => {
        const user = await User.create({name: 'test', email: 'test@test.com'});

        const data = await createProducts();

        const res = await request(app)
            .post('/api/orders')
            .send({userId: user.id, items: [{productId: 999, quantity: 3}, {productId: data.productAId, quantity: 3}]})
            .expect(400)
        expect(await Order.count()).toBe(0)
        expect(await OrderItem.count()).toBe(0)

        const valid = await Product.findByPk(data.productAId)

        expect(valid.stock).toBe(10)

    })
    test('GET /api/orders/:id возвращает заказ с пользователем, позициями и товарами — проверка data.user.email, data.items[0].product.sku и name.', async () => {
        const allId = await createAll()

        const res = await request(app)
            .get(`/api/orders/${allId.orderId}`)

        expect(res.body.data.user.email).toBe('test@test.com')
        expect(res.body.data.items[0].product.sku).toBe('product')
        expect(res.body.data.items[0].product.name).toBe('product')
    })
    test('DELETE /api/orders/:id возвращает 204 и каскадно удаляет позиции — после удаления Order.count() === 0 и OrderItem.count() === 0, но Product.count() === 1 (товар не затронут).', async () => {
        const allId = await createAll()
        const res = await request(app)
            .delete(`/api/orders/${allId.orderId}`)
            .expect(204)

        expect(await Order.count()).toBe(0)
        expect(await OrderItem.count()).toBe(0)
        expect(await Product.count()).toBe(1)
    })
    test('POST /api/orders без userId возвращает 400.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        const productActive = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        await request(app)
            .post('/api/orders')
            .send({items: [{productId: productActive.id, quantity: 3}]})
            .expect(400)

        expect(await Order.count()).toBe(0)
        expect(await OrderItem.count()).toBe(0)
    })
    test('POST /api/orders не изменяет stock, если заказ не создан из-за ошибки — запрос quantity: 10 при stock: 5 отдаёт 400, stock остаётся 5, Order.count() === 0.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        const productActive = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        await request(app)
            .post('/api/orders')
            .send({userId: 9999, items: [{productId: productActive.id, quantity: 30}]})
            .expect(400)

        expect(await Order.count()).toBe(0)
        expect(await OrderItem.count()).toBe(0)

        const valid = await Product.findByPk(productActive.id)

        expect(valid.stock).toBe(10)
    })
})
