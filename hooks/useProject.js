import {template} from "@/constants/projects/template";

export function useProject(content) {
  if (!content) return;
  const {
    main,
    about_project,
    tasks,
    solution,
    stages,
    contributions,
    results,
    conclusions,
    have_a_project,

    before_after,

    have_a_task,
  } = content;

  // console.log("fsdfsd ", have_a_project);

  const result = {
    intro: template.intro({title: main.title, img: main.preview}),
    items: [
      {
        ...template.client({
          tags: main.tags,
          img: main.client_preview,
          title: main.client_title,
        }),
      },
      {
        ...template.about({
          text: [about_project?.text_left, about_project?.text_right],
          photo: about_project?.images,
          video: about_project?.video,
        }),
      },
      {
        ...template.tasks({
          list: tasks,
        }),
      },
      {
        ...template.solution({
          text: [solution?.text_left, solution?.text_right],
          photo: solution?.images,
        }),
      },
      {
        ...template.howDoesItWorks({
          stages: stages?.items,
          img: stages?.preview,
          activeColor: stages?.active_color?.replace(/^<p>(.*?)<\/p>$/i, "$1"),
          color: stages?.inactive_color?.replace(/^<p>(.*?)<\/p>$/i, "$1"),
          lineColor: stages?.active_line_color?.replace(/^<p>(.*?)<\/p>$/i, "$1"),
        }),
      },
      {
        ...template.contribution({
          list: contributions?.items,
          img: [contributions?.desktop_line, contributions?.tablet_line, contributions?.mobile_line],
        }),
      },
      {
        ...template.result({list: results, note: null}),
      },
      ...(before_after?.text_left
        ? [
            {
              ...template.projectResult({
                img1: conclusions.images[0],
                img2: conclusions.images[0],
                text_1: before_after?.text_left,
                text_2: before_after.text_right,
              }),
            },
          ]
        : []),
      {
        ...template.conclusions({
          text: [conclusions?.text_left, conclusions?.text_right],
          photo: conclusions?.images,
        }),
      },
      {
        ...template.links({
          text: [have_a_project?.text_left, have_a_project?.text_right],
          photo: [have_a_project?.image],
          link: have_a_project?.dev_link,
          isRes: have_a_project?.show_res,
          note: have_a_task,
        }),
      },
    ],
  };

  return result;
}
