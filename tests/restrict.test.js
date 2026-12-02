const {Category, Product, User, Order, OrderItem} = require("../src/models");
require('./test.init')
const {Sequelize} = require("sequelize");

describe('restrict tests', () => {

    test('16. нельзя удалить категорию, в которой есть товары — Category.destroy() → rejects с ошибкой ForeignKeyConstraint.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        await expect(Category.destroy()).rejects.toThrow(Sequelize.ForeignKeyConstraint);
    })

    test('17. можно удалить категорию после удаления всех её товаров — удалить товары, затем категорию; Category.count() === 0.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        const product = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        product.destroy();
        category.destroy()

        expect(await Category.count()).toBe(0);
    })

    test('18. нельзя удалить товар, который присутствует в заказе — создать Product + OrderItem; product.destroy() → rejects. Это ключевой тест, показывающий разницу между CASCADE и RESTRICT.', async () => {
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
        await OrderItem.create({
            quantity: 10,
            unitPrice: 10,
            orderId: order.id,
            productId: product.id
        })

        await expect(product.destroy()).rejects.toThrow()
    })
    test('19. можно удалить товар, который не входит ни в один заказ — product.destroy() разрешается, Product.count() === 0.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        const product = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        product.destroy()

        await expect(await Product.count()).toBe(0);
    })

    test('20. удаление заказа снимает RESTRICT с товара — создать заказ с товаром, удалить заказ, затем удалить товар — теперь разрешено.', async () => {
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
        await expect(product.destroy()).rejects.toThrow()

        await orderItem.destroy()
        product.destroy()

        expect(await Product.count()).toBe(0);


    })
})