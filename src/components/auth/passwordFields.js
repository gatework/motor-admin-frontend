export function publicPasswordRules(form, passwordValidator) {
  return {
    password: [{ required: true, validator: passwordValidator, trigger: 'blur' }],
    passwordConfirmation: [
      { required: true, message: '请再次输入密码', trigger: 'blur' },
      {
        validator: (_rule, value, callback) =>
          value === form.password ? callback() : callback(new Error('两次输入的密码不一致')),
        trigger: 'blur'
      }
    ]
  }
}
