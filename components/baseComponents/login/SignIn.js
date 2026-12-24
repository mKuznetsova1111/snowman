import React from "react";
import requests from "@/redux/reducer/requests";
import UserForm from "./UserForm";
import {required} from "@/constants/form";
import styles from "./Form.module.scss";
import classNames from "classnames";
import CustomButton from "@/components/customButton/CustomButton";
import {baseConsumers} from "@PS/core";

export default function SignIn(args) {
  const inputs = [
    {
      name: "login",
      label: "E-mail: ",
      autoComplete: "email",
      defaultValue: "asd@asd.as",
      rules: {
        ...required("E-mail"),
      },
    },
    {
      name: "password",
      type: "password",
      label: "Пароль: ",
      autoComplete: "current-password",
      defaultValue: "111111",
      rules: {...required("пароль")},
    },
  ];

  return (
    <UserForm
      action={() => baseConsumers.reduxThunk({name: "login"})}
      {...args}
      inputs={inputs}
      className={classNames(args.className, styles.form)}
    >
      <CustomButton tag={"button"} type={"submit"} text={"Отправить"} className={classNames(styles.form__button)} />
    </UserForm>
  );
}
