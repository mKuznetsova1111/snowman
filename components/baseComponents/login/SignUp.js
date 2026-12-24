import React from "react";
import UserForm from "./UserForm";
import {useForm} from "react-hook-form";
import {required} from "@/constants/form";
import styles from "./Form.module.scss";
import classNames from "classnames";
import CustomButton from "@/components/customButton/CustomButton";
import {baseConsumers} from "@PS/core";

export default function SignUp(args) {
  const form = useForm();

  const inputs = [
    {
      name: "username",
      label: "Имя: ",
      autoComplete: "given-name",
      defaultValue: "Имя",
      rules: {
        ...required("Имя"),
      },
    },
    {
      type: "phone",
      name: "phone",
    },
    {
      name: "last_name",
      label: "Фамилия: ",
      autoComplete: "family-name",
      defaultValue: "Фамилия",
      rules: {
        ...required("Фамилия"),
      },
    },
    {
      name: "email",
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
      autoComplete: "new-password",
      defaultValue: "1",
    },
    {
      name: "password_repeat",
      type: "password",
      label: "Ещё раз пароль: ",
      autoComplete: "new-password",
      defaultValue: "1",
    },
    {
      type: "select",
      name: "gender",
      label: "Пол: ",
      options: [
        {label: "Жен", value: 1},
        {label: "Муж", value: 2},
        {label: "другое", value: 3},
      ],
    },
    {
      type: "checkbox",
      name: "agreement",
      labelAs: (
        <>
          Согласен с <a>политикой безопасности</a>:
        </>
      ),
      value: 1,
      defaultChecked: true,
      rules: {
        ...required({message: "Необходимо согласиться с политикой безопасности"}),
      },
    },
  ];

  return (
    <UserForm
      form={form}
      action={() => baseConsumers.reduxThunk({name: "signup"})}
      {...args}
      inputs={inputs}
      className={classNames(args?.className, styles.form)}
    >
      <CustomButton tag={"button"} type={"submit"} text={"Отправить"} className={classNames(styles.form__button)} />
    </UserForm>
  );
}
