const {Category, Product, User, Order, OrderItem} = require("../src/models");
require('./test.init')

describe('Agregats', () => {
    test('21. Order.findAll с include items и product возвращает полную структуру заказа — проверить order.items[0].product.name и order.items[0].quantity.', async () => {
        const user = await User.create({
            name: 'Ivan',
            email: 'ivan@example.com',
        });
        const category = await Category.create({
            name: 'Electronics',
            slug: 'electronics',
        });
        const product = await Product.create({
            name: 'Smartphone',
            sku: 'PHONE-001',
            price: 500,
            stock: 10,
            categoryId: category.id,
        });
        const order = await Order.create({
            userId: user.id,
            totalAmount: 1000,
        });
        await OrderItem.create({
            orderId: order.id,
            productId: product.id,
            quantity: 2,
            unitPrice: 500,
        });

        const orders = await Order.findAll({
            include: [
                {
                    model: OrderItem,
                    as: 'items',
                    include: [
                        {
                            model: Product,
                            as: 'product',
                        },
                    ],
                },
            ],
        });

        expect(orders).toHaveLength(1);
        expect(orders[0].items).toHaveLength(1);
        expect(orders[0].items[0].product.name).toBe('Smartphone');
        expect(orders[0].items[0].quantity).toBe(2);
    });

    test('22. User.findByPk с include orders и вложенным items возвращает все заказы пользователя — проверить длину user.orders и вложенность user.orders[0].items.', async () => {
        const user = await User.create({
            name: 'Anna',
            email: 'anna@example.com',
        });
        const category = await Category.create({
            name: 'Books',
            slug: 'books',
        });
        const product = await Product.create({
            name: 'Clean Code',
            sku: 'BOOK-001',
            price: 40,
            stock: 5,
            categoryId: category.id,
        });

        const order1 = await Order.create({userId: user.id, totalAmount: 40});
        const order2 = await Order.create({userId: user.id, totalAmount: 80});

        await OrderItem.create({
            orderId: order1.id,
            productId: product.id,
            quantity: 1,
            unitPrice: 40,
        });
        await OrderItem.create({
            orderId: order2.id,
            productId: product.id,
            quantity: 2,
            unitPrice: 40,
        });

        const foundUser = await User.findByPk(user.id, {
            include: [
                {
                    model: Order,
                    as: 'orders',
                    include: [
                        {
                            model: OrderItem,
                            as: 'items',
                        },
                    ],
                },
            ],
        });

        expect(foundUser.orders).toHaveLength(2);
        expect(Array.isArray(foundUser.orders[0].items)).toBe(true);
        expect(foundUser.orders[0].items).toHaveLength(1);
    });

    test('23. Product.findAll с include category и where по slug возвращает только товары этой категории.', async () => {
        const cat1 = await Category.create({name: 'Laptops', slug: 'laptops'});
        const cat2 = await Category.create({name: 'Phones', slug: 'phones'});

        await Product.create({
            name: 'MacBook',
            sku: 'LAP-001',
            price: 1500,
            categoryId: cat1.id,
        });
        await Product.create({
            name: 'ThinkPad',
            sku: 'LAP-002',
            price: 1200,
            categoryId: cat1.id,
        });
        await Product.create({
            name: 'iPhone',
            sku: 'PHN-001',
            price: 999,
            categoryId: cat2.id,
        });

        const products = await Product.findAll({
            include: [
                {
                    model: Category,
                    as: 'category',
                    where: {slug: 'laptops'},
                },
            ],
        });

        expect(products).toHaveLength(2);
        expect(products.every((p) => p.category.slug === 'laptops')).toBe(true);
    });

    test('24. Product.findAll с active: false возвращает только неактивные товары — создать активные и неактивные, проверить фильтрацию.', async () => {
        const category = await Category.create({
            name: 'Accessories',
            slug: 'accessories',
        });

        await Product.create({
            name: 'Active Mouse',
            sku: 'ACC-001',
            price: 25,
            active: true,
            categoryId: category.id,
        });
        await Product.create({
            name: 'Inactive Keyboard',
            sku: 'ACC-002',
            price: 60,
            active: false,
            categoryId: category.id,
        });
        await Product.create({
            name: 'Inactive Headset',
            sku: 'ACC-003',
            price: 80,
            active: false,
            categoryId: category.id,
        });

        const inactiveProducts = await Product.findAll({
            where: {active: false},
        });

        expect(inactiveProducts).toHaveLength(2);
        expect(inactiveProducts.every((p) => p.active === false)).toBe(true);
    });
});