const {Category, Product, User, Order, OrderItem} = require("../src/models");
require('./test.init')

describe('cascade tests', () => {
    test('11. удаление пользователя каскадно удаляет его заказы — создать User + 2 Order, user.destroy(), Order.count({ where: { userId } }) === 0.', async () => {
        const user = await User.create({name: 'test', email: 'test@test.com'});

        await Order.create({status: 'pending', totalAmount: 10, userId: user.id});
        await Order.create({status: 'pending', totalAmount: 10, userId: user.id});

        user.destroy();

        expect(await Order.findAll({where: {userId: user.id}})).toEqual([]);

    })

    test('12. удаление пользователя каскадно удаляет заказы и их позиции — цепочка User → Order → OrderItem: после user.destroy() пусты обе таблицы.', async () => {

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

        user.destroy();

        expect(await Order.findAll({where: {userId: user.id}})).toEqual([])
        expect(await OrderItem.findAll({where: {orderId: order.id}})).toEqual([])
    })

    test('13. удаление заказа каскадно удаляет его позиции — Order + 3 OrderItem, order.destroy(). Проверить для конкретного заказа, недостаточно проверить, что таблица OrderItem пустая.', async () => {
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

        order.destroy()

        expect(await Order.findAll({where: {userId: user.id}})).toEqual([])
        expect(await OrderItem.findAll({where: {id: orderItem.id}})).toEqual([])
    })


    test('14. удаление пользователя не затрагивает товары и категории — контрольный тест: Product.count() и Category.count() не изменились после user.destroy().', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});
        await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })
        const user = await User.create({name: 'test', email: 'test@test.com'});

        const categoryCount = Category.count();
        const productCount = Product.count();

        user.destroy();

        expect(Category.count()).toEqual(categoryCount);
        expect(Product.count()).toEqual(productCount);
    })

    test('15. удаление заказа одного пользователя не затрагивает заказы другого — два пользователя, у каждого по заказу; удаление первого не трогает второго.', async () => {

        const category = await Category.create({name: 'category', slug: 'category'});
        const product = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })
        const user = await User.create({name: 'test', email: 'test@test.com'});
        const user2 = await User.create({name: 'test2', email: 'test2@test.com'});
        const order = await Order.create({status: 'pending', totalAmount: 10, userId: user.id});
        const orderUser2 = await Order.create({status: 'pending', totalAmount: 10, userId: user2.id});

        order.destroy()

        expect(await Order.findAll({where: {userId: user.id}})).toEqual([]);
        expect(await Order.findAll({where: {userId: user2.id}})).not.toEqual([]);
    })
})