const { Model, Op } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static async login({ credential, password }) {
      const user = await User.unscoped().findOne({
        where: { [Op.or]: { username: credential, email: credential.toLowerCase() } },
      });
      if (user && await bcrypt.compare(password, user.hashedPassword.toString())) return User.findByPk(user.id);
    }
    static async signup({ firstName, lastName, username, email, password }) {
      const hashedPassword = await bcrypt.hash(password, 12);
      const user = await User.create({ firstName, lastName, username, email, hashedPassword });
      return User.findByPk(user.id);
    }
    static associate({ Membership, Group, Attendance }) {
      User.hasMany(Membership, { foreignKey: 'userId' });
      User.hasMany(Group, { foreignKey: 'organizerId' });
      User.hasMany(Attendance, { foreignKey: 'userId' });
    }
  }
  User.init({
    firstName: { type: DataTypes.STRING, allowNull: false, validate: { len: [1, 30] } },
    lastName: { type: DataTypes.STRING, allowNull: false, validate: { len: [1, 30] } },
    username: { type: DataTypes.STRING, unique: true, allowNull: false, validate: { is: /^[\w.-]{4,30}$/ } },
    email: { type: DataTypes.STRING, unique: true, allowNull: false, validate: { len: [3, 256], isEmail: true } },
    avatar: DataTypes.STRING(1000),
    hashedPassword: { type: DataTypes.STRING.BINARY, allowNull: false },
  }, {
    sequelize,
    modelName: 'User',
    defaultScope: { attributes: ['id', 'username', 'firstName', 'lastName', 'avatar'] },
  });
  return User;
};
