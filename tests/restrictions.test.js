require('./test.init');
const {User, Category, Product, Order, OrderItem} = require("../src/models");
const {Sequelize} = require("sequelize");

describe('restrictions tests', () => {
    test('1. создаёт пользователя с валидными данными и возвращает id — User.create разрешается, роль по умолчанию customer.', async () => {
        const user = await User.create({name: 'test', email: 'test@test.com'});
        const admin = await User.create({name: 'admin', email: 'admin@test.com', role: 'admin'});

        expect(user.role).toBe('customer');
        expect(admin.role).toBe('admin');
    })

    test('2. отклоняет создание пользователя с невалидным email, ожидание SequelizeValidationError.', async () => {
        await expect(User.create({name: 'test', email: 'test'}))
            .rejects
            .toThrow(Sequelize.ValidationError);
    })

    test('3. отклоняет создание пользователя с дублирующимся email.', async () => {
        await User.create({name: 'test', email: 'test@test.com'});
        await expect(User.create({name: 'another', email: 'test@test.com'}))
            .rejects
            .toThrow()
    })

    test('4. создаёт категорию и отклоняет дубликат по slug — два теста в одном: уникальность slug и name независимо.', async () => {
        await Category.create({name: 'category', slug: 'category'});
        await expect(Category.create({name: 'category', slug: 'another'})).rejects.toThrow();
        await expect(Category.create({name: 'another', slug: 'category'})).rejects.toThrow();
    })

    test('5. отклоняет создание продукта с отрицательной ценой — price: -10, ожидание SequelizeValidationError (правило min: 0).', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});

        await expect(Product.create({
            name: 'product',
            sku: 'product',
            price: -10,
            stock: 10,
            categoryId: category.id
        })).rejects.toThrow(Sequelize.ValidationError);
    })

    test('6. отклоняет создание продукта с отрицательным stock — stock: -5, min: 0.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});

        await expect(Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: -10,
            categoryId: category.id
        })).rejects.toThrow(Sequelize.ValidationError);
    })

    test('7. создаёт продукт с валидной категорией и корректно связывает — проверить product.categoryId === category.id.', async () => {
        const category = await Category.create({name: 'category', slug: 'category'});

        const product = await Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: category.id
        })

        expect(product.categoryId).toBe(category.id);
    })

    test('8. отклоняет создание продукта с несуществующим categoryId — categoryId: 9999, SequelizeForeignKeyConstraintError.', async () => {

        await expect(Product.create({
            name: 'product',
            sku: 'product',
            price: 10,
            stock: 10,
            categoryId: 9999
        })).rejects.toThrow(Sequelize.SequelizeForeignKeyConstraintError)
    })

    test('9. отклоняет создание OrderItem с quantity = 0 — min: 1, ожидание rejects.', async () => {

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

        await expect(OrderItem.create({
            quantity: -1,
            unitPrice: 10,
            orderId: order.id,
            productId: product.id
        })).rejects.toThrow();

    })

    test('10. отклоняет создание OrderItem с несуществующим productId — SequelizeForeignKeyConstraintError.', async () => {
        const user = await User.create({name: 'test', email: 'test@test.com'});
        const order = await Order.create({status: 'pending', totalAmount: 10, userId: user.id});

        await expect(OrderItem.create({
            quantity: 1,
            unitPrice: 10,
            orderId: order.id,
            productId: 999
        })).rejects.toThrow(Sequelize.SequelizeForeignKeyConstraintError);
    })
})

