import React from "react";
import UserForm from "./UserForm";
import {required} from "@/constants/form";
import {useUser} from "@/redux/reducer/user";
import classNames from "classnames";
import styles from "./Form.module.scss";
import CustomButton from "@/components/customButton/CustomButton";
import {baseConsumers} from "@PS/core";

export default function ProfileEdit(args) {
  const {profile} = useUser();

  const inputs1 = [
    {
      name: "username",
      label: "username: ",
      autoComplete: "username",
      defaultValue: profile?.username,
      rules: {
        ...required("username"),
      },
    },
    {
      name: "first_name",
      label: "Имя : ",
      autoComplete: "given-name",
      defaultValue: profile?.first_name,
      rules: {
        ...required("Имя"),
      },
    },
    {
      name: "last_name",
      label: "Фамилия : ",
      autoComplete: "family-name",
      defaultValue: profile?.last_name,
      rules: {...required("Фамилия")},
    },
    {
      name: "email",
      label: "E-mail: ",
      autoComplete: "email",
      defaultValue: profile?.email,
      rules: {
        ...required("E-mail"),
      },
    },
  ];
  const inputs2 = [
    {
      labelProps: {style: {display: "none"}},
      name: "username",
      label: "username: ",
      autoComplete: "username",
      defaultValue: profile?.username,
      rules: {
        ...required("username"),
      },
    },
    {
      name: "password",
      type: "password",
      autoComplete: "current-password",
      label: "Текущий пароль: ",
      rules: {...required("")},
    },
    {
      name: "new_password",
      type: "password",
      autoComplete: "new-password",
      label: "Новый пароль: ",
      rules: {...required("")},
    },
    {
      name: "new_password",
      type: "password",
      autoComplete: "new-password",
      label: "Ещё раз новый пароль: ",
      rules: {...required("")},
    },
  ];

  return (
    <>
      <UserForm
        action={() => baseConsumers.reduxThunk({name: "update"})}
        inputs={inputs1}
        {...args}
        className={classNames(args.className, styles.form)}
      >
        <button type="submit">Отправить</button>
      </UserForm>
      <hr
        style={{
          borderColor: "red",
        }}
      />
      <UserForm className={classNames(args.className, styles.form)} title={"Сменить пароль"} inputs={inputs2}>
        <CustomButton tag={"button"} type={"submit"} text={"Отправить"} className={classNames(styles.form__button)} />
      </UserForm>

      <hr />

      <button
        onClick={() => {
          baseConsumers.reduxThunk({name: "logout"});
        }}
      >
        Выйти
      </button>
    </>
  );
}
