const {sequelize} = require('../src/models');

beforeAll(async () => {
    await sequelize.sync({force: true});
})

afterEach(async () => {
    await sequelize.truncate({cascade: true, restartIdentity: true});
})

afterAll(async () => {
    await sequelize.truncate({cascade: true, restartIdentity: true});
    await sequelize.close();
})

