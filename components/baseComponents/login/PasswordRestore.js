import React, {useRef} from "react";
import {required} from "@/constants/form";
import Input from "@/components/baseComponents/gui/input/Input";
import classNames from "classnames";
import styles from "./Form.module.scss";
import Form from "@/components/baseComponents/gui/form/Form";
import {post} from "@PS/frontend";
import UserForm from "@/components/baseComponents/login/UserForm";

export default function PasswordRestore() {
  const onSubmit = useRef(data => {
    post("/user/password-restore", data);
  });
  const inputs = [
    {
      name: "email",
      label: "E-mail: ",
      autoComplete: "email",
      defaultValue: "asd@asd.as",
      rules: {
        ...required("E-mail"),
      },
    },
  ];
  return (
    <UserForm onSubmit={onSubmit.current} className={classNames(styles.form)} inputs={inputs}>
      <button type="submit">Отправить</button>
    </UserForm>
  );
}
