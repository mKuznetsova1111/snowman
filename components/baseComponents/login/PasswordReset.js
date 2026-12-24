import React, {useRef} from "react";
import {required} from "@/constants/form";
import Form from "@/components/baseComponents/gui/form/Form";
import {useForm} from "react-hook-form";
import Input from "@/components/baseComponents/gui/input/Input";
import classNames from "classnames";
import styles from "./Form.module.scss";
import {post} from "@PS/frontend";
import UserForm from "@/components/baseComponents/login/UserForm";

function getToken() {
  return new URLSearchParams(global.location?.search).get("token");
}

export default function PasswordReset() {
  const onSubmit = useRef(data => {
    post("/user/password-reset", {
      ...data,
      reset_password_token: getToken(),
    });
  });
  const form = useForm();

  const inputs = [
    {
      labelProps: {style: {display: "none"}},
      name: "username",
      label: "username: ",
      autoComplete: "username",
      rules: {
        ...required("username"),
      },
    },
    {
      name: "password",
      type: "password",
      label: "Пароль: ",
      autoComplete: "new-password",
      defaultValue: "1",
      rules: {...required("password")},
    },
    {
      name: "password_repeat",
      type: "password",
      label: "Ещё раз пароль: ",
      autoComplete: "new-password",
      defaultValue: "1",
    },
  ];
  return (
    <UserForm onSubmit={onSubmit.current} form={form} className={classNames(styles.form)} inputs={inputs}>
      <div>Token: `{getToken()}`</div>
      <button type="submit">Отправить</button>
    </UserForm>
  );
}
